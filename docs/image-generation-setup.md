# 文生图功能部署指南

## 1. 环境变量配置

### 1.1 配置阿里云API Key
在云开发控制台设置环境变量：
1. 进入云开发控制台
2. 点击"设置" -> "环境变量"
3. 添加新的环境变量：
   - 变量名：`DASHSCOPE_API_KEY`
   - 变量值：您的阿里云百炼API Key（格式：sk-xxxxxx）

### 1.2 获取API Key
1. 访问 [阿里云百炼控制台](https://bailian.console.aliyun.com/)
2. 创建应用并获取API Key
3. 确保账户有足够的调用额度

## 2. 云函数部署

### 2.1 部署imageGeneration云函数
1. 右键点击 `cloudfunctions/imageGeneration` 文件夹
2. 选择"上传并部署：云端安装依赖"
3. 等待部署完成

## 3. 数据库集合

### 3.1 创建image_tasks集合
在云开发控制台创建新集合：
- 集合名：`image_tasks`
- 用途：存储图片生成任务信息

### 3.2 字段说明
| 字段名 | 类型 | 说明 |
|--------|------|------|
| `_id` | String | 系统自动生成 |
| `taskId` | String | 阿里云任务ID |
| `openid` | String | 用户openid |
| `prompt` | String | 正向提示词 |
| `negative_prompt` | String | 负向提示词 |
| `size` | String | 图片尺寸 |
| `n` | Number | 生成数量 |
| `status` | String | 任务状态 |
| `results` | Array | 生成结果 |
| `createTime` | Date | 创建时间 |
| `updateTime` | Date | 更新时间 |
| `endTime` | Date | 完成时间 |

### 3.3 数据库权限
设置合适的权限规则：
```javascript
// 读权限
{
  "read": "doc.openid == auth.openid"
}

// 写权限
{
  "write": "doc.openid == auth.openid"
}
```

## 4. 功能说明

### 4.1 文生图流程
1. 用户输入提示词和负向提示词
2. 调用云函数创建生成任务
3. 轮询查询任务状态
4. 任务完成后显示生成结果

### 4.2 云函数接口

#### createTask - 创建任务
```javascript
{
  action: 'createTask',
  prompt: '正向提示词',
  negative_prompt: '负向提示词',
  size: '1024*1024',
  n: 1
}
```

#### getResult - 查询结果
```javascript
{
  action: 'getResult',
  taskId: '任务ID'
}
```

#### regenerate - 重新生成
```javascript
{
  action: 'regenerate',
  prompt: '正向提示词',
  negative_prompt: '负向提示词',
  size: '1024*1024',
  n: 1
}
```

### 4.3 使用的模型
- 模型名称：`wan2.2-t2i-plus`
- 支持中英文提示词
- 支持智能提示词改写
- 图片尺寸：1024x1024
- 生成时间：约10-30秒

## 5. 费用说明

### 5.1 调用费用
- 按生成的图片数量计费
- 具体费用请查看阿里云百炼控制台

### 5.2 云开发费用
- 云函数调用费用
- 数据库读写费用
- 云存储费用（如需保存图片）

## 6. 测试指南

### 6.1 功能测试
1. 登录小程序
2. 进入"创作"页面
3. 输入提示词（如："一只可爱的猫咪，卡通风格"）
4. 点击"生成图片"
5. 等待生成完成
6. 查看生成结果

### 6.2 错误排查
- 检查API Key是否正确配置
- 确认云函数部署成功
- 查看云函数日志排查错误
- 确保账户有足够的调用额度

## 7. 优化建议

### 7.1 性能优化
- 实现图片本地缓存
- 添加生成历史记录
- 支持批量生成

### 7.2 用户体验
- 添加提示词推荐
- 支持图片风格选择
- 实现图片收藏功能

## 8. 安全考虑

### 8.1 内容审核
- 对用户输入的提示词进行内容过滤
- 对生成的图片进行安全检查

### 8.2 使用限制
- 添加用户调用频率限制
- 设置每日生成图片数量上限

## 9. 扩展功能

可以考虑添加的功能：
- 图片编辑和后处理
- 多种AI模型支持
- 社区分享功能
- 图片商业化授权
