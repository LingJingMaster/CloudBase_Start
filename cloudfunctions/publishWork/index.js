// 发布作品云函数
const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// HTTP请求辅助函数，用于下载图片
function downloadImage(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`下载失败: ${res.statusCode}`))
        return
      }

      const chunks = []
      res.on('data', (chunk) => {
        chunks.push(chunk)
      })
      
      res.on('end', () => {
        const buffer = Buffer.concat(chunks)
        resolve(buffer)
      })
    }).on('error', (error) => {
      reject(error)
    })
  })
}

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { imageUrl, prompt, negativePrompt, taskId } = event
  
  try {
    console.log('开始发布作品:', { imageUrl, prompt, taskId, openid: wxContext.OPENID })
    
    // 1. 验证参数
    if (!imageUrl || !prompt) {
      return { success: false, error: '缺少必要参数' }
    }
    
    // 2. 获取用户信息
    const userResult = await db.collection('users').where({
      openid: wxContext.OPENID
    }).get()
    
    if (userResult.data.length === 0) {
      return { success: false, error: '用户不存在' }
    }
    
    const userInfo = userResult.data[0]
    
    // 3. 下载图片
    console.log('开始下载图片:', imageUrl)
    const imageBuffer = await downloadImage(imageUrl)
    
    // 4. 生成文件名
    const timestamp = new Date().getTime()
    const fileName = `${timestamp}_${wxContext.OPENID}.jpg`
    const cloudPath = `images/${fileName}`
    
    // 5. 上传到云存储
    console.log('上传图片到云存储:', cloudPath)
    const uploadResult = await cloud.uploadFile({
      cloudPath: cloudPath,
      fileContent: imageBuffer
    })
    
    if (!uploadResult.fileID) {
      throw new Error('图片上传失败')
    }
    
    // 6. 保存作品信息到数据库
    const workData = {
      openid: wxContext.OPENID,
      userId: userInfo._id,
      userName: userInfo.nickName,
      userAvatar: userInfo.avatarUrl,
      imageUrl: uploadResult.fileID, // 云存储的文件ID
      originalImageUrl: imageUrl, // 原始生成的图片地址
      prompt: prompt,
      negativePrompt: negativePrompt || '',
      taskId: taskId || '',
      createTime: new Date(),
      likes: 0,
      views: 0,
      status: 'published' // 发布状态
    }
    
    console.log('保存作品信息到数据库:', workData)
    const saveResult = await db.collection('images').add({
      data: workData
    })
    
    console.log('作品发布成功:', saveResult._id)
    
    return {
      success: true,
      workId: saveResult._id,
      imageUrl: uploadResult.fileID,
      message: '作品发布成功！'
    }
    
  } catch (error) {
    console.error('发布作品失败:', error)
    return {
      success: false,
      error: error.message || '发布失败'
    }
  }
}
