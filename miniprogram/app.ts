// app.ts
App<IAppOption>({
  globalData: {
    userInfo: null,
    openid: '',
  },
  onLaunch() {
    console.log('App launched');
    
    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'test-4gj8sbrc33dbc87b',
        traceUser: true,
      });
    }
    
    // 检查用户登录状态
    this.checkLoginStatus();
  },
  
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo');
    const openid = wx.getStorageSync('openid');
    
    if (userInfo && openid) {
      this.globalData.userInfo = userInfo;
      this.globalData.openid = openid;
      console.log('用户已登录:', userInfo);
    }
  },
  
  // 获取openid
  async getOpenId() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'login',
      });
      const openid = res.result.openid;
      this.globalData.openid = openid;
      wx.setStorageSync('openid', openid);
      return openid;
    } catch (error) {
      console.error('获取openid失败:', error);
      return null;
    }
  },
});