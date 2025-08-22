// Create image page controller
const app = getApp<IAppOption>()

Page({
  data: {
    promptText: '',
    negativePrompt: '',
    isGenerating: false,
    currentTaskId: '',
    generationProgress: '准备中...',
    promptTags: [
      { text: '写实' },
      { text: '动漫' },
      { text: '电影感' },
      { text: '梦幻' },
      { text: '水彩' },
      { text: '赛博朋克' },
      { text: '油画' },
      { text: '卡通' },
      { text: '科幻' },
      { text: '古风' }
    ]
  },

  onLoad() {
    // Page initialization
  },

  onPromptChange(e: any) {
    this.setData({
      promptText: e.detail.value
    });
  },

  onNegativePromptChange(e: any) {
    this.setData({
      negativePrompt: e.detail.value
    });
  },

  onTagTap(e: any) {
    const tag = e.currentTarget.dataset.tag;
    let currentPrompt = this.data.promptText;
    
    // Add tag to prompt text with a comma if there's already content
    if (currentPrompt && !currentPrompt.endsWith('，') && !currentPrompt.endsWith(',')) {
      currentPrompt += '，';
    }
    
    currentPrompt += tag;
    
    this.setData({
      promptText: currentPrompt
    });
  },

  // 生成图片
  async generateImage() {
    // 检查用户是否登录
    if (!app.globalData.userInfo) {
      wx.showModal({
        title: '请先登录',
        content: '需要登录后才能使用图片生成功能',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
        }
      })
      return
    }

    if (!this.data.promptText.trim()) {
      wx.showToast({
        title: '请输入图片描述',
        icon: 'error'
      });
      return;
    }

    try {
      // 设置生成状态
      this.setData({
        isGenerating: true,
        generationProgress: '正在创建任务...'
      });

      // 调用云函数创建生成任务
      const createResult = await this.callCloudFunction('imageGeneration', {
        action: 'createTask',
        prompt: this.data.promptText.trim(),
        negative_prompt: this.data.negativePrompt.trim(),
        size: '1024*1024',
        n: 1
      });

      if (!createResult.success) {
        throw new Error(createResult.error || '创建任务失败');
      }

      const taskId = createResult.data.taskId;
      this.setData({
        currentTaskId: taskId,
        generationProgress: '任务已创建，正在生成中...'
      });

      // 开始轮询任务状态
      await this.pollTaskResult(taskId);

    } catch (error) {
      console.error('生成图片失败:', error);
      wx.showModal({
        title: '生成失败',
        content: error.message || '图片生成失败，请重试',
        showCancel: false
      });
      
      this.setData({
        isGenerating: false,
        generationProgress: '准备中...'
      });
    }
  },

  // 轮询任务结果
  async pollTaskResult(taskId: string, maxAttempts: number = 30) {
    let attempts = 0;
    
    const poll = async () => {
      try {
        attempts++;
        
        this.setData({
          generationProgress: `生成中... (${attempts}/${maxAttempts})`
        });

        const result = await this.callCloudFunction('imageGeneration', {
          action: 'getResult',
          taskId: taskId
        });

        if (!result.success) {
          throw new Error(result.error || '查询结果失败');
        }

        const status = result.data.status;
        
        switch (status) {
          case 'SUCCEEDED':
            // 生成成功，跳转到结果页面
            this.setData({
              isGenerating: false,
              generationProgress: '生成完成！'
            });
            
            wx.navigateTo({
              url: `/pages/generated/index?taskId=${taskId}&prompt=${encodeURIComponent(this.data.promptText)}&negative=${encodeURIComponent(this.data.negativePrompt)}`
            });
            break;
            
          case 'FAILED':
            throw new Error('图片生成失败');
            
          case 'PENDING':
          case 'RUNNING':
            // 继续轮询
            if (attempts < maxAttempts) {
              setTimeout(poll, 2000); // 2秒后再次查询
            } else {
              throw new Error('生成超时，请重试');
            }
            break;
            
          default:
            throw new Error(`未知状态: ${status}`);
        }
        
      } catch (error) {
        console.error('轮询任务结果失败:', error);
        this.setData({
          isGenerating: false,
          generationProgress: '准备中...'
        });
        
        wx.showModal({
          title: '生成失败',
          content: error.message || '图片生成失败，请重试',
          showCancel: false
        });
      }
    };
    
    // 开始轮询
    poll();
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