// index.ts
// 获取应用实例
const app = getApp<IAppOption>()
const defaultAvatarUrl = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

interface UserInfo {
  avatarUrl: string;
  nickName: string;
  openid?: string;
  _id?: string;
}

Component({
  data: {
    motto: 'AI 画廊 - 欢迎您',
    userInfo: {
      avatarUrl: defaultAvatarUrl,
      nickName: '',
    } as UserInfo,
    hasUserInfo: false,
    isLoggedIn: false,
    isRegistering: false,
    showEditProfile: false,
    tempUserInfo: {
      avatarUrl: defaultAvatarUrl,
      nickName: '',
    } as UserInfo,
    uploading: false,
    canIUseGetUserProfile: wx.canIUse('getUserProfile'),
    canIUseNicknameComp: wx.canIUse('input.type.nickname'),
  },
  
  lifetimes: {
    attached() {
      this.checkLoginStatus()
    }
  },
  
  methods: {
    // 检查登录状态
    checkLoginStatus() {
      const userInfo = wx.getStorageSync('userInfo')
      const openid = wx.getStorageSync('openid')
      
      if (userInfo && openid) {
        this.setData({
          userInfo: userInfo,
          hasUserInfo: true,
          isLoggedIn: true
        })
      }
    },
    
    // 微信授权登录
    async wxLogin() {
      console.log('wxLogin 方法被调用')
      
      try {
        wx.showLoading({ title: '登录中...' })
        console.log('开始登录流程')
        
        // 检查云开发环境
        if (!wx.cloud) {
          throw new Error('云开发环境未初始化')
        }
        
        // 1. 获取openid
        console.log('开始获取openid')
        const openid = await this.getOpenId()
        console.log('获取到的openid:', openid)
        
        if (!openid) {
          throw new Error('获取openid失败')
        }
        
        // 2. 尝试登录
        console.log('开始调用userAuth云函数')
        const loginResult = await this.callCloudFunction('userAuth', {
          action: 'login'
        })
        console.log('云函数返回结果:', loginResult)
        
        if (loginResult.success) {
          // 用户已存在，直接登录
          console.log('用户已存在，直接登录')
          this.handleLoginSuccess(loginResult.data)
        } else {
          // 用户不存在，需要注册
          console.log('用户不存在，进入注册流程')
          this.setData({ isRegistering: true })
          wx.hideLoading()
          wx.showToast({
            title: '请完善个人信息',
            icon: 'none'
          })
        }
      } catch (error) {
        wx.hideLoading()
        console.error('登录失败详细错误:', error)
        console.error('错误堆栈:', error.stack)
        
        let errorMessage = '登录失败，请重试'
        if (error.message) {
          errorMessage = error.message
        }
        
        wx.showModal({
          title: '登录失败',
          content: `错误信息: ${errorMessage}`,
          showCancel: false
        })
      }
    },
    
    // 用户注册
    async registerUser() {
      const { nickName, avatarUrl } = this.data.userInfo
      
      if (!nickName.trim()) {
        wx.showToast({
          title: '请输入昵称',
          icon: 'none'
        })
        return
      }
      
      try {
        wx.showLoading({ title: '注册中...' })
        
        const result = await this.callCloudFunction('userAuth', {
          action: 'register',
          userInfo: {
            nickName: nickName.trim(),
            avatarUrl: avatarUrl
          }
        })
        
        if (result.success) {
          this.handleLoginSuccess(result.data)
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        wx.hideLoading()
        console.error('注册失败:', error)
        wx.showToast({
          title: error.message || '注册失败，请重试',
          icon: 'none'
        })
      }
    },
    
    // 登录成功处理
    handleLoginSuccess(userData: any) {
      const userInfo = {
        nickName: userData.nickName,
        avatarUrl: userData.avatarUrl,
        openid: userData.openid,
        _id: userData._id
      }
      
      // 保存到本地存储
      wx.setStorageSync('userInfo', userInfo)
      wx.setStorageSync('openid', userData.openid)
      
      // 更新全局数据
      app.globalData.userInfo = userInfo
      app.globalData.openid = userData.openid
      
      this.setData({
        userInfo: userInfo,
        hasUserInfo: true,
        isLoggedIn: true,
        isRegistering: false
      })
      
      wx.hideLoading()
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })
      
      // 可以跳转到主页面
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/home/index'
        })
      }, 1500)
    },
    
    // 获取openid
    async getOpenId(): Promise<string | null> {
      try {
        console.log('调用login云函数获取openid')
        const result = await wx.cloud.callFunction({
          name: 'login'
        })
        console.log('login云函数返回结果:', result)
        
        if (result.result && result.result.openid) {
          return result.result.openid
        } else {
          console.error('云函数返回结果中没有openid:', result)
          return null
        }
      } catch (error) {
        console.error('获取openid失败详细错误:', error)
        return null
      }
    },
    
    // 调用云函数
    async callCloudFunction(name: string, data: any) {
      const result = await wx.cloud.callFunction({
        name,
        data
      })
      return result.result
    },
    
    // 头像选择
    onChooseAvatar(e: any) {
      const { avatarUrl } = e.detail
      this.setData({
        "userInfo.avatarUrl": avatarUrl,
      })
    },
    
    // 昵称输入
    onInputChange(e: any) {
      const nickName = e.detail.value
      this.setData({
        "userInfo.nickName": nickName,
      })
    },
    
    // 注销登录
    logout() {
      wx.showModal({
        title: '确认注销',
        content: '确定要注销登录吗？',
        success: (res) => {
          if (res.confirm) {
            wx.removeStorageSync('userInfo')
            wx.removeStorageSync('openid')
            app.globalData.userInfo = null
            app.globalData.openid = ''
            
            this.setData({
              userInfo: {
                avatarUrl: defaultAvatarUrl,
                nickName: '',
              },
              hasUserInfo: false,
              isLoggedIn: false,
              isRegistering: false
            })
            
            wx.showToast({
              title: '已注销登录',
              icon: 'success'
            })
          }
        }
      })
    },
    
    // 编辑资料
    editProfile() {
      this.setData({
        showEditProfile: true,
        tempUserInfo: {
          ...this.data.userInfo
        }
      })
    },

    // 关闭编辑弹窗
    closeEditProfile() {
      this.setData({
        showEditProfile: false
      })
    },

    // 弹窗可见性变化
    onEditProfileClose(e: any) {
      this.setData({
        showEditProfile: e.detail.visible
      })
    },

    // 上传头像
    async uploadAvatar() {
      try {
        wx.showLoading({ title: '选择图片中...' })

        // 选择图片
        const chooseResult = await wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          sizeType: ['compressed']
        })

        if (chooseResult.tempFiles.length === 0) {
          wx.hideLoading()
          return
        }

        const tempFilePath = chooseResult.tempFiles[0].tempFilePath
        
        wx.showLoading({ title: '上传中...' })

        // 上传到云存储
        const uploadResult = await wx.cloud.uploadFile({
          cloudPath: `avatars/${this.data.userInfo._id}.${tempFilePath.split('.').pop()}`,
          filePath: tempFilePath
        })

        // 更新临时用户信息
        this.setData({
          'tempUserInfo.avatarUrl': uploadResult.fileID
        })

        wx.hideLoading()
        wx.showToast({
          title: '头像上传成功',
          icon: 'success'
        })

      } catch (error) {
        wx.hideLoading()
        console.error('上传头像失败:', error)
        wx.showToast({
          title: '上传失败，请重试',
          icon: 'none'
        })
      }
    },

    // 昵称输入变化
    onEditNicknameChange(e: any) {
      this.setData({
        'tempUserInfo.nickName': e.detail.value
      })
    },

    // 保存资料
    async saveProfile() {
      const { tempUserInfo } = this.data

      if (!tempUserInfo.nickName.trim()) {
        wx.showToast({
          title: '请输入昵称',
          icon: 'none'
        })
        return
      }

      try {
        this.setData({ uploading: true })

        // 调用云函数更新用户资料
        const result = await this.callCloudFunction('userAuth', {
          action: 'updateProfile',
          userInfo: {
            nickName: tempUserInfo.nickName.trim(),
            avatarUrl: tempUserInfo.avatarUrl
          }
        })

        if (result.success) {
          // 更新本地用户信息
          const updatedUserInfo = {
            ...this.data.userInfo,
            nickName: tempUserInfo.nickName.trim(),
            avatarUrl: tempUserInfo.avatarUrl
          }

          // 保存到本地存储和全局数据
          wx.setStorageSync('userInfo', updatedUserInfo)
          app.globalData.userInfo = updatedUserInfo

          this.setData({
            userInfo: updatedUserInfo,
            showEditProfile: false
          })

          wx.showToast({
            title: '保存成功',
            icon: 'success'
          })
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        console.error('保存资料失败:', error)
        wx.showToast({
          title: error.message || '保存失败，请重试',
          icon: 'none'
        })
      } finally {
        this.setData({ uploading: false })
      }
    },

    // 测试云开发连接
    async testCloudFunction() {
      console.log('开始测试云开发连接')
      
      try {
        wx.showLoading({ title: '测试中...' })
        
        // 检查云开发环境
        if (!wx.cloud) {
          throw new Error('云开发环境未初始化，请检查基础库版本')
        }
        
        console.log('云开发环境已初始化')
        
        // 测试调用login云函数
        const result = await wx.cloud.callFunction({
          name: 'login'
        })
        
        console.log('测试云函数调用成功:', result)
        
        wx.hideLoading()
        wx.showModal({
          title: '测试成功',
          content: `云函数调用成功\nOpenID: ${result.result?.openid || '未获取到'}`,
          showCancel: false
        })
        
      } catch (error) {
        wx.hideLoading()
        console.error('测试失败:', error)
        
        let errorMsg = '未知错误'
        if (error.errMsg) {
          errorMsg = error.errMsg
        } else if (error.message) {
          errorMsg = error.message
        }
        
        wx.showModal({
          title: '测试失败',
          content: `错误信息: ${errorMsg}\n\n可能原因:\n1. 云函数未部署\n2. 云开发环境ID错误\n3. 网络连接问题`,
          showCancel: false
        })
      }
    },

    // 事件处理函数（保留原有功能）
    bindViewTap() {
      wx.navigateTo({
        url: '../logs/logs',
      })
    },
  },
})
