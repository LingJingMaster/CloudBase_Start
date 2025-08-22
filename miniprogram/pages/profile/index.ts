// Profile page controller
const app = getApp<IAppOption>()

interface UserImage {
  _id: string;
  imageUrl: string;
  prompt: string;
  negativePrompt?: string;
  createTime: string;
  likes: number;
  views: number;
}

interface UserInfo {
  avatarUrl: string;
  nickName: string;
  openid: string;
  _id: string;
}

Page({
  data: {
    isLoggedIn: false,
    isRegistering: false,
    userInfo: {
      avatarUrl: '',
      nickName: '',
      openid: '',
      _id: ''
    } as UserInfo,
    tempUserInfo: {
      avatarUrl: 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0',
      nickName: '',
      openid: '',
      _id: ''
    } as UserInfo,
    userImages: [] as UserImage[],
    loading: false
  },

  onLoad() {
    this.checkLoginStatus();
  },

  onShow() {
    // 每次显示页面时刷新登录状态
    this.checkLoginStatus();
    if (this.data.isLoggedIn) {
      this.getUserImages();
    }
  },

  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo');
    const openid = wx.getStorageSync('openid');
    
    if (userInfo && openid) {
      this.setData({
        isLoggedIn: true,
        userInfo: userInfo
      });
      // 更新全局数据
      app.globalData.userInfo = userInfo;
      app.globalData.openid = openid;
    } else {
      this.setData({
        isLoggedIn: false,
        userInfo: {
          avatarUrl: '',
          nickName: '',
          openid: '',
          _id: ''
        }
      });
    }
  },

  // 微信登录
  async handleLogin() {
    try {
      wx.showLoading({ title: '登录中...' });
      
      // 获取openid
      const openid = await this.getOpenId();
      if (!openid) {
        throw new Error('获取openid失败');
      }
      
      // 尝试登录
      const loginResult = await this.callCloudFunction('userAuth', {
        action: 'login'
      });
      
      if (loginResult.success) {
        // 用户已存在，直接登录
        this.handleLoginSuccess(loginResult.data);
      } else {
        // 用户不存在，显示注册界面
        this.setData({ 
          isRegistering: true,
          'tempUserInfo.openid': openid
        });
        wx.hideLoading();
        wx.showToast({
          title: '请完善个人信息',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('登录失败:', error);
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    }
  },

  // 登录成功处理
  handleLoginSuccess(userData: any) {
    const userInfo = {
      nickName: userData.nickName,
      avatarUrl: userData.avatarUrl,
      openid: userData.openid,
      _id: userData._id
    };
    
    // 保存到本地存储
    wx.setStorageSync('userInfo', userInfo);
    wx.setStorageSync('openid', userData.openid);
    
    // 更新全局数据
    app.globalData.userInfo = userInfo;
    app.globalData.openid = userData.openid;
    
    this.setData({
      isLoggedIn: true,
      userInfo: userInfo
    });
    
    wx.hideLoading();
    wx.showToast({
      title: '登录成功',
      icon: 'success'
    });
    
    // 获取用户图片
    this.getUserImages();
  },

  // 获取openid
  async getOpenId(): Promise<string | null> {
    try {
      const result = await wx.cloud.callFunction({
        name: 'login'
      });
      return result.result.openid;
    } catch (error) {
      console.error('获取openid失败:', error);
      return null;
    }
  },

  // 调用云函数
  async callCloudFunction(name: string, data: any) {
    const result = await wx.cloud.callFunction({
      name,
      data
    });
    return result.result;
  },

  // 获取用户的发布作品
  async getUserImages() {
    try {
      this.setData({ loading: true });

      console.log('开始获取用户作品:', app.globalData.openid);
      
      const result = await this.callCloudFunction('getUserWorks', {
        openid: app.globalData.openid
      });

      if (result.success) {
        console.log('用户作品获取成功:', result.data);
        
        const userImages = result.data.map((item: any) => ({
          _id: item._id,
          imageUrl: item.imageUrl,
          prompt: item.prompt,
          negativePrompt: item.negativePrompt,
          createTime: this.formatTime(item.createTime),
          likes: item.likes || 0,
          views: item.views || 0
        }));

        this.setData({
          userImages: userImages,
          loading: false
        });
      } else {
        throw new Error(result.error);
      }

    } catch (error) {
      console.error('获取用户作品失败:', error);
      this.setData({
        loading: false,
        userImages: []
      });
      
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  // 格式化时间
  formatTime(date: any) {
    if (!date) return '';
    
    const time = new Date(date);
    const now = new Date();
    const diff = now.getTime() - time.getTime();
    
    // 转换为分钟
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (minutes < 60) {
      return `${minutes}分钟前`;
    } else if (hours < 24) {
      return `${hours}小时前`;
    } else if (days < 30) {
      return `${days}天前`;
    } else {
      return time.toLocaleDateString();
    }
  },

  // 注销登录
  logout() {
    wx.showModal({
      title: '确认注销',
      content: '确定要注销登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('userInfo');
          wx.removeStorageSync('openid');
          app.globalData.userInfo = null;
          app.globalData.openid = '';
          
          this.setData({
            isLoggedIn: false,
            userInfo: {
              avatarUrl: '',
              nickName: '',
              openid: '',
              _id: ''
            },
            userImages: []
          });
          
          wx.showToast({
            title: '已注销登录',
            icon: 'success'
          });
        }
      }
    });
  },

  navigateToCreate() {
    wx.navigateTo({
      url: '/pages/create/index'
    });
  },

  // 查看图片详情
  viewImageDetail(e: any) {
    const { id } = e.currentTarget.dataset;
    // 可以跳转到图片详情页面
    console.log('查看图片详情:', id);
  },

  // 头像选择
  onChooseAvatar(e: any) {
    const { avatarUrl } = e.detail;
    this.setData({
      'tempUserInfo.avatarUrl': avatarUrl,
    });
  },

  // 昵称输入
  onInputChange(e: any) {
    const nickName = e.detail.value;
    this.setData({
      'tempUserInfo.nickName': nickName,
    });
  },

  // 用户注册
  async registerUser() {
    const { tempUserInfo } = this.data;
    
    if (!tempUserInfo.nickName.trim()) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'error'
      });
      return;
    }

    try {
      wx.showLoading({ title: '注册中...' });
      
      const result = await this.callCloudFunction('userAuth', {
        action: 'register',
        userInfo: {
          nickName: tempUserInfo.nickName.trim(),
          avatarUrl: tempUserInfo.avatarUrl
        }
      });
      
      if (result.success) {
        this.handleLoginSuccess(result.data);
        this.setData({ isRegistering: false });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      wx.hideLoading();
      console.error('注册失败:', error);
      wx.showToast({
        title: error.message || '注册失败，请重试',
        icon: 'error'
      });
    }
  }
}); 