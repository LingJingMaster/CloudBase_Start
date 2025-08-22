// 用户认证相关云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action, userInfo } = event
  
  try {
    switch (action) {
      case 'register':
        return await registerUser(wxContext.OPENID, userInfo)
      case 'login':
        return await loginUser(wxContext.OPENID)
      case 'updateProfile':
        return await updateUserProfile(wxContext.OPENID, userInfo)
      case 'getUserInfo':
        return await getUserInfo(wxContext.OPENID)
      default:
        return { success: false, error: '未知操作' }
    }
  } catch (error) {
    console.error('云函数执行错误:', error)
    return { success: false, error: error.message }
  }
}

// 用户注册
async function registerUser(openid, userInfo) {
  try {
    // 检查用户是否已存在
    const existingUser = await db.collection('users').where({
      openid: openid
    }).get()
    
    if (existingUser.data.length > 0) {
      return { success: false, error: '用户已存在' }
    }
    
    // 创建新用户
    const userData = {
      openid: openid,
      nickName: userInfo.nickName || '',
      avatarUrl: userInfo.avatarUrl || '',
      createTime: new Date(),
      updateTime: new Date(),
      loginCount: 1,
      lastLoginTime: new Date()
    }
    
    const result = await db.collection('users').add({
      data: userData
    })
    
    return {
      success: true,
      data: {
        userId: result._id,
        ...userData
      }
    }
  } catch (error) {
    console.error('注册用户失败:', error)
    return { success: false, error: '注册失败' }
  }
}

// 用户登录
async function loginUser(openid) {
  try {
    const user = await db.collection('users').where({
      openid: openid
    }).get()
    
    if (user.data.length === 0) {
      return { success: false, error: '用户不存在，请先注册' }
    }
    
    const userData = user.data[0]
    
    // 更新登录信息
    await db.collection('users').doc(userData._id).update({
      data: {
        loginCount: userData.loginCount + 1,
        lastLoginTime: new Date(),
        updateTime: new Date()
      }
    })
    
    return {
      success: true,
      data: userData
    }
  } catch (error) {
    console.error('用户登录失败:', error)
    return { success: false, error: '登录失败' }
  }
}

// 更新用户资料
async function updateUserProfile(openid, userInfo) {
  try {
    const user = await db.collection('users').where({
      openid: openid
    }).get()
    
    if (user.data.length === 0) {
      return { success: false, error: '用户不存在' }
    }
    
    const updateData = {
      updateTime: new Date()
    }
    
    if (userInfo.nickName) updateData.nickName = userInfo.nickName
    if (userInfo.avatarUrl) updateData.avatarUrl = userInfo.avatarUrl
    
    await db.collection('users').doc(user.data[0]._id).update({
      data: updateData
    })
    
    return { success: true, data: updateData }
  } catch (error) {
    console.error('更新用户资料失败:', error)
    return { success: false, error: '更新失败' }
  }
}

// 获取用户信息
async function getUserInfo(openid) {
  try {
    const user = await db.collection('users').where({
      openid: openid
    }).get()
    
    if (user.data.length === 0) {
      return { success: false, error: '用户不存在' }
    }
    
    return {
      success: true,
      data: user.data[0]
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return { success: false, error: '获取用户信息失败' }
  }
}
