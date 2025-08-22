// Generated image page controller
const app = getApp<IAppOption>()

Page({
  data: {
    isLoading: true,
    isRegenerating: false,
    isPublishing: false,
    taskId: '',
    promptText: '',
    negativePrompt: '',
    generatedImages: [] as string[],
    currentImageIndex: 0,
    taskData: null as any
  },

  onLoad(options: any) {
    // Get parameters from URL
    if (options.taskId) {
      this.setData({
        taskId: options.taskId,
        promptText: options.prompt ? decodeURIComponent(options.prompt) : '',
        negativePrompt: options.negative ? decodeURIComponent(options.negative) : ''
      });
      
      // 加载任务结果
      this.loadTaskResult(options.taskId);
    } else {
      wx.showModal({
        title: '参数错误',
        content: '缺少任务ID参数',
        showCancel: false,
        success: () => {
          wx.navigateBack();
        }
      });
    }
  },

  // 加载任务结果
  async loadTaskResult(taskId: string) {
    try {
      const result = await this.callCloudFunction('imageGeneration', {
        action: 'getResult',
        taskId: taskId
      });

      if (!result.success) {
        throw new Error(result.error || '获取结果失败');
      }

      const taskData = result.data;
      
      if (taskData.status === 'SUCCEEDED' && taskData.results && taskData.results.length > 0) {
        const images = taskData.results.map((item: any) => item.url);
        
        this.setData({
          isLoading: false,
          generatedImages: images,
          taskData: taskData
        });
      } else {
        throw new Error('任务未完成或没有生成结果');
      }
      
    } catch (error) {
      console.error('加载结果失败:', error);
      wx.showModal({
        title: '加载失败',
        content: error.message || '获取生成结果失败',
        showCancel: false,
        success: () => {
          wx.navigateBack();
        }
      });
    }
  },

  // 预览图片
  previewImage() {
    if (this.data.generatedImages.length > 0) {
      wx.previewImage({
        current: this.data.generatedImages[this.data.currentImageIndex],
        urls: this.data.generatedImages
      });
    }
  },

  // 切换图片（如果生成了多张）
  switchImage(e: any) {
    const index = e.currentTarget.dataset.index;
    this.setData({
      currentImageIndex: index
    });
  },

  // 重新生成
  async handleRegenerate() {
    try {
      this.setData({
        isRegenerating: true
      });

      wx.showLoading({ title: '重新生成中...' });

      const result = await this.callCloudFunction('imageGeneration', {
        action: 'regenerate',
        prompt: this.data.promptText,
        negative_prompt: this.data.negativePrompt,
        size: '1024*1024',
        n: 1
      });

      if (!result.success) {
        throw new Error(result.error || '重新生成失败');
      }

      wx.hideLoading();
      wx.showToast({
        title: '开始重新生成',
        icon: 'success'
      });

      // 跳转回创作页面
      setTimeout(() => {
        wx.navigateBack();
      }, 1000);

    } catch (error) {
      wx.hideLoading();
      console.error('重新生成失败:', error);
      wx.showModal({
        title: '重新生成失败',
        content: error.message || '请重试',
        showCancel: false
      });
    } finally {
      this.setData({
        isRegenerating: false
      });
    }
  },

  // 发布作品
  async publishWork() {
    try {
      // 检查登录状态
      if (!app.globalData.userInfo) {
        wx.showModal({
          title: '提示',
          content: '请先登录后再发布作品',
          showCancel: false
        });
        return;
      }

      this.setData({
        isPublishing: true
      });

      wx.showLoading({ title: '发布中...' });

      const currentImage = this.data.generatedImages[this.data.currentImageIndex];
      
      const result = await this.callCloudFunction('publishWork', {
        imageUrl: currentImage,
        prompt: this.data.promptText,
        negativePrompt: this.data.negativePrompt,
        taskId: this.data.taskId
      });

      if (!result.success) {
        throw new Error(result.error || '发布失败');
      }

      wx.hideLoading();
      wx.showModal({
        title: '发布成功',
        content: '作品已成功发布到画廊！',
        showCancel: false,
        success: () => {
          // 跳转到我的页面查看发布的作品
          wx.switchTab({
            url: '/pages/profile/index'
          });
        }
      });

    } catch (error) {
      wx.hideLoading();
      console.error('发布失败:', error);
      
      wx.showModal({
        title: '发布失败',
        content: error.message || '请重试',
        showCancel: false
      });
    } finally {
      this.setData({
        isPublishing: false
      });
    }
  },

  // 保存图片到相册
  async saveImage() {
    try {
      const currentImage = this.data.generatedImages[this.data.currentImageIndex];
      
      // 请求保存到相册权限
      const authRes = await wx.getSetting();
      if (!authRes.authSetting['scope.writePhotosAlbum']) {
        await wx.authorize({
          scope: 'scope.writePhotosAlbum'
        });
      }

      wx.showLoading({ title: '保存中...' });

      // 下载图片
      const downloadRes = await wx.downloadFile({
        url: currentImage
      });

      // 保存到相册
      await wx.saveImageToPhotosAlbum({
        filePath: downloadRes.tempFilePath
      });

      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });

    } catch (error) {
      wx.hideLoading();
      console.error('保存失败:', error);
      
      if (error.errMsg && error.errMsg.includes('cancel')) {
        wx.showToast({
          title: '用户取消授权',
          icon: 'none'
        });
      } else {
        wx.showToast({
          title: '保存失败',
          icon: 'none'
        });
      }
    }
  },

  // 调用云函数
  async callCloudFunction(name: string, data: any) {
    const result = await wx.cloud.callFunction({
      name,
      data
    });
    return result.result;
  }
}); 