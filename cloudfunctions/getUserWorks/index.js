// 获取用户发布作品云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { openid } = event
  
  try {
    console.log('获取用户作品，openid:', openid || wxContext.OPENID)
    
    // 使用传入的openid或者当前用户的openid
    const targetOpenid = openid || wxContext.OPENID
    
    if (!targetOpenid) {
      return { success: false, error: '用户身份验证失败' }
    }
    
    // 从images集合中查询该用户发布的作品
    const result = await db.collection('images')
      .where({
        openid: targetOpenid,
        status: 'published'
      })
      .orderBy('createTime', 'desc') // 按创建时间倒序排列
      .limit(50) // 限制返回50个作品
      .get()
    
    console.log('查询结果:', result.data.length, '个作品')
    
    return {
      success: true,
      data: result.data,
      count: result.data.length
    }
    
  } catch (error) {
    console.error('获取用户作品失败:', error)
    return {
      success: false,
      error: error.message || '获取作品失败'
    }
  }
}
