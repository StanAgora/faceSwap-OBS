# 实时换脸服务 API 文档

## 基本信息

| 项目 | 说明 |
|------|------|
| **服务地址** | `https://www.namifusion.com/data/api/v1` |
| **协议** | HTTP/REST |
| **数据格式** | JSON（除 Source 接口使用 `multipart/form-data`） |
| **认证方式** | Bearer Token |

### 通用请求头

```http
Content-Type: application/json
Authorization: Bearer {token}
```

**示例 Token**：`JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No`（仅用于测试，生产环境请使用服务端配置的密钥）

---

## 接口列表

### 1. Acquire - 获取资源ID

```
POST /faceswap/acquire
```

**描述**：申请一个 FaceSwap 会话的资源标识符。生成唯一的 `resource_id` 并存储到 Redis（5分钟过期）。

**请求体**：
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| appid | string | 是 | 应用ID |
| channel_id | string | 是 | 频道/房间ID |
| publish_uid | string | 是 | 发布者用户ID |
| instance_id | string | 是 | 实例会话ID（业务层标识） |

**请求示例**：
```bash
curl -X 'POST' \
  'https://www.namifusion.com/data/api/v1/faceswap/acquire' \
  -H 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
  -H 'Content-Type: application/json' \
  -d '{
  "appid": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "instance_id": "user_123_session"
}'
```

**成功响应 (200)**：
```json
{
  "createTs": 1704067200,
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "instance_id": "user_123_session",
  "resource_id": "329a54222bc04316b318fc490ef7435c"
}
```

**响应字段说明**：
| 字段 | 类型 | 说明 |
|------|------|------|
| createTs | int | 创建时间戳（Unix 秒） |
| channel_id | string | 频道ID |
| publish_uid | string | 发布者用户ID |
| instance_id | string | 实例会话ID |
| resource_id | string | 资源ID（用于后续接口调用，5分钟有效） |

**错误响应**：
所有错误响应都遵循以下格式：
```json
{
  "code": 1003,
  "message": "Unauthorized: Invalid authentication token"
}
```

| HTTP状态码 | 错误码 | 错误信息 | 描述 |
|------------|--------|----------|------|
| 200 | 1003 | Unauthorized: Invalid authentication token | 认证令牌无效 |
| 200 | 1005 | Internal server error | 服务器内部错误 |

---

### 2. Start - 启动会话

```
POST /faceswap/resourceid/{resource_id}/start
```

**描述**：使用获取到的 `resource_id` 启动面部交换会话。服务会自动查找可用的机器并分配会话。

**路径参数**：
| 参数 | 类型 | 说明 |
|------|------|------|
| resource_id | string | 从 Acquire 接口获取的资源ID |

**请求体**：
| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| instance_id | string | 是 | - | 实例会话ID |
| maxIdleTime | int | 否 | 60 | 最大空闲时间（秒），超时自动断开 |
| app_id | string | 是 | - | 应用ID |
| channel_id | string | 是 | - | 频道/房间ID |
| token | string | 是 | - | Agora 认证令牌 |
| publish_uid | string | 是 | - | 发布者用户ID |
| video_width | int | 否 | 1280 | 视频宽度 |
| video_height | int | 否 | 720 | 视频高度 |
| video_fps | int | 否 | 30 | 视频帧率 |
| subscribe_video_uid | string | 否 | null | 订阅视频的用户ID |
| subscribe_audio_uid | string | 否 | null | 订阅音频的用户ID |
| publish_video | bool | 否 | true | 是否发布视频 |
| publish_audio | bool | 否 | false | 是否发布音频 |
| webhook | string | 否 | null | Webhook 回调 URL |

**请求示例**：
```bash
curl -X 'POST' \
  'https://www.namifusion.com/data/api/v1/faceswap/resourceid/329a54222bc04316b318fc490ef7435c/start' \
  -H 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
  -H 'Content-Type: application/json' \
  -d '{
  "instance_id": "user_123_session",
  "maxIdleTime": 600,
  "app_id": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "token": "",
  "publish_uid": "18888",
  "video_width": 1280,
  "video_height": 720,
  "video_fps": 30,
  "subscribe_video_uid": "7209",
  "subscribe_audio_uid": "7209",
  "publish_video": true,
  "publish_audio": false
}'
```

**成功响应 (200)**：
```json
{
  "code": 200,
  "message": "",
  "app_id": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "subscribe_video_uid": "7209",
  "subscribe_audio_uid": "7209",
  "instance_id": "user_123_session",
  "resource_id": "329a54222bc04316b318fc490ef7435c",
  "session_id": "329a54222bc04316b318fc490ef7435c"
}
```

**响应字段说明**：
| 字段 | 类型 | 说明 |
|------|------|------|
| code | int | 状态码（200 表示成功） |
| message | string | 消息 |
| app_id | string | 应用ID |
| channel_id | string | 频道ID |
| publish_uid | string | 发布者用户ID |
| subscribe_video_uid | string/null | 订阅视频的用户ID |
| subscribe_audio_uid | string/null | 订阅音频的用户ID |
| instance_id | string | 实例会话ID |
| resource_id | string | 资源ID |
| session_id | string | 会话ID（用于后续接口调用） |

**错误响应**：
所有错误响应都遵循以下格式：
```json
{
  "code": 2001,
  "message": "Invalid resource_id"
}
```

| HTTP状态码 | 错误码 | 错误信息 | 描述 |
|------------|--------|----------|------|
| 200 | 1003 | Unauthorized: Invalid authentication token | 认证令牌无效 |
| 200 | 2001 | Invalid resource_id | 资源ID无效或已过期 |
| 200 | 2002 | Invalid video parameters | 视频参数无效（由机器端返回） |
| 200 | 2003 | Invalid token | Agora 认证令牌无效 |
| 200 | 2004 | Resource not found | 资源不存在 |
| 200 | 2005 | Session already started | 会话已启动 |
| 200 | 2006 | Failed to start session | 启动会话失败（没有可用机器或其他错误） |

---

### 3. Query - 查询会话状态

```
POST /faceswap/resourceid/{resource_id}/sid/{session_id}/query
```

**描述**：查询 FaceSwap 会话的当前状态。

**路径参数**：
| 参数 | 类型 | 说明 |
|------|------|------|
| resource_id | string | 资源ID |
| session_id | string | 会话ID（从 Start 接口获取） |

**请求体**：
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| app_id | string | 是 | 应用ID |
| channel_id | string | 是 | 频道/房间ID |
| publish_uid | string | 是 | 发布者用户ID |
| instance_id | string | 是 | 实例会话ID |

**请求示例**：
```bash
curl -X 'POST' \
  'https://www.namifusion.com/data/api/v1/faceswap/resourceid/45846178fe2e48ada3073f4d62c7aad4/sid/329a54222bc04316b318fc490ef7435c/query' \
  -H 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
  -H 'Content-Type: application/json' \
  -d '{
  "app_id": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "instance_id": "user_123_session"
}'
```

**成功响应 (200)**：
```json
{
  "code": 200,
  "message": "",
  "connected": true,
  "app_id": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "instance_id": "user_123_session",
  "uptime": 125,
  "idle_time": 3,
  "expire_timeout": 600
}
```

**响应字段说明**：
| 字段 | 类型 | 说明 |
|------|------|------|
| code | int | 状态码（200 表示成功） |
| message | string | 消息 |
| connected | bool | 是否已连接 |
| app_id | string | 应用ID |
| channel_id | string | 频道ID |
| publish_uid | string | 发布者用户ID |
| instance_id | string | 实例会话ID |
| uptime | int/null | 连接持续时间（秒） |
| idle_time | int/null | 空闲时间（秒），即距上次收到视频/音频帧的时间 |
| expire_timeout | int/null | 过期超时设置（秒），通过 Start 接口的 `maxIdleTime` 参数配置 |

**错误响应**：
所有错误响应都遵循以下格式：
```json
{
  "code": 3001,
  "message": "Session not found"
}
```

| HTTP状态码 | 错误码 | 错误信息 | 描述 |
|------------|--------|----------|------|
| 200 | 1003 | Unauthorized: Invalid authentication token | 认证令牌无效 |
| 200 | 3001 | Session not found | 会话不存在 |
| 200 | 3002 | Invalid session_id | 会话ID无效 |
| 200 | 3003 | Session expired | 会话已过期 |
| 200 | 3004 | Failed to query session | 查询会话失败 |

---

### 4. Stop - 停止会话

```
POST /faceswap/resourceid/{resource_id}/sid/{session_id}/stop
```

**描述**：停止 FaceSwap 会话。

**路径参数**：
| 参数 | 类型 | 说明 |
|------|------|------|
| resource_id | string | 资源ID |
| session_id | string | 会话ID |

**请求体**：
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| app_id | string | 是 | 应用ID |
| channel_id | string | 是 | 频道/房间ID |
| publish_uid | string | 是 | 发布者用户ID |
| instance_id | string | 是 | 实例会话ID |

**请求示例**：
```bash
curl -X 'POST' \
  'https://www.namifusion.com/data/api/v1/faceswap/resourceid/45846178fe2e48ada3073f4d62c7aad4/sid/45846178fe2e48ada3073f4d62c7aad4/stop' \
  -H 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
  -H 'Content-Type: application/json' \
  -d '{
  "app_id": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "instance_id": "user_123_session"
}'
```

**成功响应 (200)**：
```json
{
  "code": 200,
  "message": "",
  "app_id": "aab8b8f5a8cd4469a63042fcfafe7063",
  "channel_id": "test_akool_avatar",
  "publish_uid": "18888",
  "instance_id": "user_123_session",
  "uptime": 500
}
```

**响应字段说明**：
| 字段 | 类型 | 说明 |
|------|------|------|
| code | int | 状态码（200 表示成功） |
| message | string | 消息 |
| app_id | string | 应用ID |
| channel_id | string | 频道ID |
| publish_uid | string | 发布者用户ID |
| instance_id | string | 实例会话ID |
| uptime | int/null | 会话持续时间（秒） |

**错误响应**：
所有错误响应都遵循以下格式：
```json
{
  "code": 4001,
  "message": "Session not found"
}
```

| HTTP状态码 | 错误码 | 错误信息 | 描述 |
|------------|--------|----------|------|
| 200 | 1003 | Unauthorized: Invalid authentication token | 认证令牌无效 |
| 200 | 4001 | Session not found | 会话不存在 |
| 200 | 4002 | Session already stopped | 会话已停止 |
| 200 | 4003 | Failed to stop session | 停止会话失败 |

---

### 5. Source - 上传源人脸图片

```
POST /faceswap/resourceid/{resource_id}/sid/{session_id}/source
```

**描述**：上传用于面部交换的源图像。

**路径参数**：
| 参数 | 类型 | 说明 |
|------|------|------|
| resource_id | string | 资源ID |
| session_id | string | 会话ID |

**请求格式**：`multipart/form-data`

**请求参数**：
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | file | 是 | 人脸图片文件（JPEG/PNG/WebP/GIF） |

**请求示例**：
```bash
curl -X 'POST' \
  'https://www.namifusion.com/data/api/v1/faceswap/resourceid/45846178fe2e48ada3073f4d62c7aad4/sid/329a54222bc04316b318fc490ef7435c/source' \
  -H 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
  -F 'file=@/path/to/your/image.jpg'
```

**成功响应 (200)**：
```json
{
  "code": 200,
  "message": "success"
}
```

**响应字段说明**：
| 字段 | 类型 | 说明 |
|------|------|------|
| code | int | 状态码（200 表示成功） |
| message | string | 消息 |

**错误响应**：
所有错误响应都遵循以下格式：
```json
{
  "code": 5001,
  "message": "Invalid file format"
}
```

| HTTP状态码 | 错误码 | 错误信息 | 描述 |
|------------|--------|----------|------|
| 200 | 1003 | Unauthorized: Invalid authentication token | 认证令牌无效 |
| 200 | 5001 | Invalid file format | 文件格式不支持 |
| 200 | 5002 | File too large | 文件过大 |
| 200 | 5003 | No face detected | 未检测到人脸 |
| 200 | 5004 | Session not found | 会话不存在 |
| 200 | 5005 | Request entity too large | 请求实体过大 |
| 200 | 5006 | Failed to process image | 图像处理失败 |

**注意事项**：
- 文件大小建议小于 5MB
- 超时时间：2 分钟
- 必须先调用 Start 接口启动会话后才能上传图片

---

## 典型调用流程

### 完整流程示例

```
1. POST /faceswap/acquire
   → 获取 resource_id
   
2. POST /faceswap/resourceid/{resource_id}/start
   → 启动会话，获取 session_id
   
3. POST /faceswap/resourceid/{resource_id}/sid/{session_id}/source
   → 上传源人脸图片（可选，可多次上传）
   
4. POST /faceswap/resourceid/{resource_id}/sid/{session_id}/query
   → 查询会话状态（可选，可多次查询）
   
5. POST /faceswap/resourceid/{resource_id}/sid/{session_id}/stop
   → 停止会话
```

---

## 会话管理说明

- **resource_id 有效期**：5 分钟（从 Acquire 接口调用开始计算）
- **自动过期**：通过 `maxIdleTime` 参数配置，默认 60 秒无活动自动断开
- **机器分配**：服务会自动查找可用的机器并分配会话
- **会话记录**：所有会话信息会记录到数据库

---

## 超时设置

| 接口类型 | 超时时间 | 说明 |
|----------|----------|------|
| 普通接口 | 10 秒 | Acquire、Start、Query、Stop |
| 上传接口 | 2 分钟（120 秒） | Source 接口 |

---

## 错误码说明

### 错误响应格式

所有错误响应都遵循以下格式（HTTP 状态码通常为 200，错误信息在响应体中）：
```json
{
  "code": 2001,
  "message": "Invalid resource_id"
}
```

### 错误码分类

#### 认证相关错误 (1000-1999)
| 错误码 | 错误信息 | 描述 |
|--------|----------|------|
| 1001 | Invalid appid | 应用ID无效或不存在 |
| 1002 | Missing required parameters | 缺少必要参数 |
| 1003 | Unauthorized: Invalid authentication token | 认证令牌无效 |
| 1004 | Rate limit exceeded | 请求频率超限 |
| 1005 | Internal server error | 服务器内部错误 |

#### 会话管理错误 (2000-2999)
| 错误码 | 错误信息 | 描述 |
|--------|----------|------|
| 2001 | Invalid resource_id | 资源ID无效或已过期 |
| 2002 | Invalid video parameters | 视频参数无效 |
| 2003 | Invalid token | Agora 认证令牌无效 |
| 2004 | Resource not found | 资源不存在 |
| 2005 | Session already started | 会话已启动 |
| 2006 | Failed to start session | 启动会话失败 |

#### 查询相关错误 (3000-3999)
| 错误码 | 错误信息 | 描述 |
|--------|----------|------|
| 3001 | Session not found | 会话不存在 |
| 3002 | Invalid session_id | 会话ID无效 |
| 3003 | Session expired | 会话已过期 |
| 3004 | Failed to query session | 查询会话失败 |

#### 会话控制错误 (4000-4999)
| 错误码 | 错误信息 | 描述 |
|--------|----------|------|
| 4001 | Session not found | 会话不存在 |
| 4002 | Session already stopped | 会话已停止 |
| 4003 | Failed to stop session | 停止会话失败 |

#### 文件处理错误 (5000-5999)
| 错误码 | 错误信息 | 描述 |
|--------|----------|------|
| 5001 | Invalid file format | 文件格式不支持 |
| 5002 | File too large | 文件过大 |
| 5003 | No face detected | 未检测到人脸 |
| 5004 | Session not found | 会话不存在 |
| 5005 | Request entity too large | 请求实体过大 |
| 5006 | Failed to process image | 图像处理失败 |

### HTTP 状态码说明

| HTTP状态码 | 说明 |
|------------|------|
| 200 | 请求成功（包括业务错误，错误信息在响应体的 `code` 字段中） |
| 400 | 请求格式错误（JSON 解析失败等） |
| 401 | 认证失败（未提供 token 或 token 格式错误） |
| 404 | 路由不存在 |
| 500 | 服务器内部错误 |

---

## 最佳实践

1. **错误处理**：始终检查响应中的 `code` 字段，即使 HTTP 状态码为 200
   - 成功：`code: 200`
   - 失败：`code: 1000-5999`，查看 `message` 字段获取详细错误信息
2. **超时设置**：建议为所有请求设置合理的超时时间
   - 普通接口：10 秒
   - 上传接口：2 分钟
3. **资源清理**：确保使用 Stop 接口清理不再使用的会话
4. **文件大小**：Source 接口上传的图像文件建议小于 5MB
5. **并发控制**：注意 resource_id 的有效期，避免过期后调用 Start 接口
6. **认证 Token**：使用服务端配置的有效 token，不要使用示例 token 进行生产环境调用

