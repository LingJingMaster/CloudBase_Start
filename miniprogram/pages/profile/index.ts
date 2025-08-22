// Profile page controller
const app = getApp<IAppOption>()

interface UserImage {
  id: number;
  imageUrl: string;
  promptText: string;
  createTime: string;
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

  // 获取用户图片（暂时使用模拟数据）
  getUserImages() {
    this.setData({ loading: true });
    
    // 模拟API调用
    setTimeout(() => {
      const mockUserImages: UserImage[] = [
        {
          id: 1,
          imageUrl: 'https://picsum.photos/id/243/600/600',
          promptText: '魔法森林，神秘光芒，梦幻色彩，童话风格',
          createTime: '2024-01-15 14:30:00'
        },
        {
          id: 2,
          imageUrl: 'https://picsum.photos/id/244/600/600',
          promptText: '海边日落，沙滩，椰子树，橙红色天空',
          createTime: '2024-01-14 16:45:00'
        },
        {
          id: 3,
          imageUrl: 'https://picsum.photos/id/247/600/600',
          promptText: '猫咪探险家，宇宙背景，太空服，动漫风格',
          createTime: '2024-01-13 10:20:00'
        }
      ];

      this.setData({
        userImages: mockUserImages,
        loading: false
      });
    }, 800);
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