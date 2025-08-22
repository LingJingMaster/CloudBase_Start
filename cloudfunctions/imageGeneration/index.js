// 文生图云函数
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// HTTP请求辅助函数
function httpRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => {
        data += chunk
      })
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          data: data
        })
      })
    })
    
    req.on('error', (error) => {
      reject(error)
    })
    
    if (postData) {
      req.write(postData)
    }
    
    req.end()
  })
}

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action, prompt, taskId, negative_prompt, size = "1024*1024", n = 1 } = event
  
  // 获取环境变量中的API KEY
  const API_KEY = process.env.DASHSCOPE_API_KEY
  
  if (!API_KEY) {
    return { success: false, error: 'API_KEY未配置' }
  }
  
  try {
    switch (action) {
      case 'createTask':
        return await createImageTask(wxContext.OPENID, prompt, negative_prompt, size, n, API_KEY)
      case 'getResult':
        return await getTaskResult(taskId, API_KEY)
      case 'regenerate':
        return await regenerateImage(wxContext.OPENID, prompt, negative_prompt, size, n, API_KEY)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('云函数执行错误:', error)
    return { success: false, error: error.message }
  }
}

// 创建文生图任务
async function createImageTask(openid, prompt, negative_prompt, size, n, apiKey) {
  try {
    console.log('开始创建图片生成任务:', { openid, prompt, size, n })
    
    if (!prompt || !prompt.trim()) {
      return { success: false, error: '提示词不能为空' }
    }

    if (!apiKey) {
      return { success: false, error: 'API密钥未配置' }
    }

    // 构建请求体
    const requestBody = {
      model: "wan2.2-t2i-plus",
      input: {
        prompt: prompt.trim()
      },
      parameters: {
        size: size,
        n: n,
        watermark: false, // 不添加水印
        prompt_extend: true // 开启智能改写
      }
    }

    // 如果有反向提示词，添加到请求中
    if (negative_prompt && negative_prompt.trim()) {
      requestBody.input.negative_prompt = negative_prompt.trim()
    }

    // 调用阿里云API创建任务
    const postData = JSON.stringify(requestBody)
    const options = {
      hostname: 'dashscope.aliyuncs.com',
      port: 443,
      path: '/api/v1/services/aigc/text2image/image-synthesis',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-DashScope-Async': 'enable',
        'Content-Length': Buffer.byteLength(postData)
      }
    }

    console.log('发送请求到阿里云API:', options.path)
    const response = await httpRequest(options, postData)
    console.log('阿里云API响应状态:', response.statusCode)
    
    if (response.statusCode !== 200) {
      console.error('API请求失败:', response.statusCode, response.data)
      throw new Error(`HTTP ${response.statusCode}: ${response.data}`)
    }

    const result = JSON.parse(response.data)
    console.log('API响应结果:', result)
    
    if (result.output && result.output.task_id) {
      // 保存任务信息到数据库
      const taskData = {
        taskId: result.output.task_id,
        openid: openid,
        prompt: prompt.trim(),
        negative_prompt: negative_prompt?.trim() || '',
        size: size,
        n: n,
        status: result.output.task_status || 'PENDING',
        createTime: new Date(),
        updateTime: new Date()
      }

      await db.collection('image_tasks').add({
        data: taskData
      })

      return {
        success: true,
        data: {
          taskId: result.output.task_id,
          status: result.output.task_status,
          requestId: result.request_id
        }
      }
    } else {
      return {
        success: false,
        error: result.message || '创建任务失败',
        code: result.code
      }
    }
  } catch (error) {
    console.error('创建任务失败:', error)
    return { success: false, error: '创建任务失败: ' + error.message }
  }
}

// 查询任务结果
async function getTaskResult(taskId, apiKey) {
  try {
    if (!taskId) {
      return { success: false, error: '任务ID不能为空' }
    }

    // 调用阿里云API查询结果
    const options = {
      hostname: 'dashscope.aliyuncs.com',
      port: 443,
      path: `/api/v1/tasks/${taskId}`,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    }

    const response = await httpRequest(options)
    
    if (response.statusCode !== 200) {
      throw new Error(`HTTP ${response.statusCode}: ${response.data}`)
    }

    const result = JSON.parse(response.data)
    
    if (result.output) {
      // 更新数据库中的任务状态
      const taskQuery = await db.collection('image_tasks').where({
        taskId: taskId
      }).get()

      if (taskQuery.data.length > 0) {
        const updateData = {
          status: result.output.task_status,
          updateTime: new Date()
        }

        // 如果任务成功，保存结果
        if (result.output.task_status === 'SUCCEEDED' && result.output.results) {
          updateData.results = result.output.results
          updateData.endTime = new Date(result.output.end_time)
        }

        // 如果任务失败，保存错误信息
        if (result.output.task_status === 'FAILED') {
          updateData.errorCode = result.code
          updateData.errorMessage = result.message
        }

        await db.collection('image_tasks').doc(taskQuery.data[0]._id).update({
          data: updateData
        })
      }

      return {
        success: true,
        data: {
          taskId: result.output.task_id,
          status: result.output.task_status,
          submitTime: result.output.submit_time,
          endTime: result.output.end_time,
          results: result.output.results || [],
          taskMetrics: result.output.task_metrics
        }
      }
    } else {
      return {
        success: false,
        error: result.message || '查询结果失败',
        code: result.code
      }
    }
  } catch (error) {
    console.error('查询结果失败:', error)
    return { success: false, error: '查询结果失败: ' + error.message }
  }
}

// 重新生成图片
async function regenerateImage(openid, prompt, negative_prompt, size, n, apiKey) {
  try {
    // 重新生成就是创建一个新任务
    return await createImageTask(openid, prompt, negative_prompt, size, n, apiKey)
  } catch (error) {
    console.error('重新生成失败:', error)
    return { success: false, error: '重新生成失败: ' + error.message }
  }
}
