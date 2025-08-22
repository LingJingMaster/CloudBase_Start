# CloudBase_Start

基于微信云开发的AI画廊小程序，提供完整的用户登录注册、资料管理功能。

## ✨ 功能特性

### 🔐 用户认证系统
- 微信快速登录
- 用户注册与资料完善
- 头像上传到云存储
- 个人资料编辑
- 安全的用户状态管理

### 🎨 AI文生图功能
- 基于阿里云百炼wan2.2-t2i-plus模型
- 支持中英文提示词
- 负向提示词过滤
- 智能提示词改写
- 实时生成进度显示
- 图片保存到相册
- 重新生成功能

### 🎨 UI设计
- 现代化的界面设计
- 响应式布局
- 流畅的交互动画
- 基于TDesign组件库

### ☁️ 云开发集成
- 云函数处理业务逻辑
- 云数据库存储用户信息
- 云存储管理用户头像
- 完整的错误处理机制

## 🏗️ 技术架构

### 前端技术
- **框架**: 微信小程序原生框架
- **语言**: TypeScript
- **UI组件**: TDesign for 小程序
- **样式**: WXSS

### 后端技术
- **云开发**: 微信云开发
- **云函数**: Node.js
- **数据库**: 云数据库
- **存储**: 云存储

## 📁 项目结构

```
CloudBase_Start/
├── miniprogram/                 # 小程序主目录
│   ├── app.ts                  # 小程序入口文件
│   ├── app.json                # 小程序配置
│   ├── app.wxss                # 全局样式
│   ├── pages/                  # 页面目录
│   │   ├── index/              # 首页（登录注册）
│   │   ├── home/               # 主页
│   │   ├── profile/            # 个人中心
│   │   ├── create/             # 创作页面
│   │   └── generated/          # 生成结果页
│   ├── assets/                 # 静态资源
│   └── utils/                  # 工具函数
├── cloudfunctions/             # 云函数目录
│   ├── login/                  # 获取openid
│   ├── userAuth/               # 用户认证相关
│   └── imageGeneration/        # AI文生图功能
├── docs/                       # 文档目录
│   ├── cloud-setup.md          # 云开发部署指南
│   ├── avatar-upload-guide.md  # 头像上传功能说明
│   └── troubleshooting.md      # 故障排除指南
└── README.md                   # 项目说明
```

## 🚀 快速开始

### 1. 环境准备
- 安装微信开发者工具
- 确保基础库版本 >= 2.2.3
- 开通微信云开发服务

### 2. 克隆项目
```bash
git clone https://github.com/yourusername/CloudBase_Start.git
cd CloudBase_Start
```

### 3. 配置云开发
1. 修改 `miniprogram/app.ts` 中的环境ID
2. 在微信开发者工具中打开项目
3. 配置 `project.config.json` 中的appid

### 4. 配置环境变量
在云开发控制台设置环境变量：
- `DASHSCOPE_API_KEY`: 阿里云百炼API Key

### 5. 部署云函数
```bash
# 在微信开发者工具中
# 右键 cloudfunctions/login 选择"上传并部署：云端安装依赖"
# 右键 cloudfunctions/userAuth 选择"上传并部署：云端安装依赖"
# 右键 cloudfunctions/imageGeneration 选择"上传并部署：云端安装依赖"
```

### 6. 创建数据库集合
在云开发控制台创建集合：
- `users`: 用户信息
- `image_tasks`: 图片生成任务

### 7. 运行项目
在微信开发者工具中编译运行

## 📋 云开发配置

### 云函数列表
- `login`: 获取用户openid
- `userAuth`: 用户注册、登录、资料更新
- `imageGeneration`: AI文生图功能

### 数据库集合
- `users`: 用户信息表
  - openid: 用户唯一标识
  - nickName: 用户昵称
  - avatarUrl: 头像URL
  - createTime: 创建时间
  - loginCount: 登录次数
- `image_tasks`: 图片生成任务表
  - taskId: 阿里云任务ID
  - openid: 用户openid
  - prompt: 提示词
  - status: 任务状态
  - results: 生成结果

### 云存储目录
- `avatars/`: 用户头像存储目录

## 🔧 开发指南

### 本地开发
1. 在微信开发者工具中打开项目
2. 确保云开发环境正确配置
3. 启用"不校验合法域名"选项

### 真机调试
1. 使用微信开发者工具的真机调试功能
2. 确保云函数已正确部署
3. 测试头像上传等功能

### 调试技巧
- 查看控制台日志定位问题
- 使用"测试云开发连接"功能验证环境
- 参考 `docs/troubleshooting.md` 解决常见问题

## 📖 文档说明

- [云开发部署指南](docs/cloud-setup.md)
- [头像上传功能说明](docs/avatar-upload-guide.md)
- [AI文生图功能说明](docs/image-generation-setup.md)
- [故障排除指南](docs/troubleshooting.md)

## 🤝 贡献指南

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🙏 致谢

- [TDesign](https://tdesign.tencent.com/) - UI 组件库
- [微信云开发](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html) - 后端服务

## 📞 联系方式

如有问题或建议，请提交 Issue 或 Pull Request。

---

⭐ 如果这个项目对你有帮助，请给它一个星标！
