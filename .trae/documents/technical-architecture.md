## 1. 架构设计

```mermaid
graph TB
    subgraph "前端 (端口 3813)"
        FE["React + Vite + TailwindCSS"]
        FE --> Pages["页面层"]
        Pages --> Dashboard["首页看板"]
        Pages --> FloorPlan["场馆平面图"]
        Pages --> VisitorReserve["入馆预约"]
        Pages --> DeviceReserve["设备预约"]
        Pages --> AdminPanel["管理员面板"]
        FE --> Store["Zustand 状态管理"]
        FE --> API_Client["API 客户端"]
    end

    subgraph "后端 (端口 8813)"
        BE["Express + TypeScript"]
        BE --> Routes["路由层"]
        Routes --> VisitorCtrl["客流控制器"]
        Routes --> DeviceCtrl["设备控制器"]
        Routes --> AdminCtrl["管理员控制器"]
        Routes --> ReserveCtrl["预约控制器"]
        BE --> Services["服务层"]
        Services --> VisitorSvc["客流服务"]
        Services --> DeviceSvc["设备服务"]
        Services --> AdminSvc["管理员服务"]
        Services --> BillingSvc["计费服务"]
    end

    subgraph "数据层"
        DB["SQLite 数据库"]
        MockData["Mock 初始数据"]
    end

    API_Client -->|"HTTP REST"| Routes
    Services --> DB
    DB --> MockData
```

## 2. 技术说明

- **前端**：React@18 + TailwindCSS@3 + Vite
- **初始化工具**：vite-init
- **后端**：Express@4 + TypeScript (ESM)
- **数据库**：SQLite (better-sqlite3)
- **状态管理**：Zustand
- **路由**：react-router-dom
- **图表**：recharts
- **图标**：lucide-react
- **动画**：framer-motion

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 首页看板 |
| `/floor-plan` | 场馆平面图 |
| `/visitor-reserve` | 入馆预约 |
| `/device-reserve` | 互动设备预约 |
| `/admin` | 管理员面板 |
| `/admin/login` | 管理员登录 |

## 4. API 定义

### 4.1 客流相关

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/visitors/current` | 获取当前在场游客数量 |
| GET | `/api/visitors/stats` | 获取客流统计数据 |
| GET | `/api/visitors/capacity` | 获取各展区容量上限 |

### 4.2 预约相关

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/reservations/slots` | 获取可预约时段列表 |
| POST | `/api/reservations/visitor` | 创建入馆预约 |
| GET | `/api/reservations/visitor/:date` | 查询某日预约情况 |
| POST | `/api/reservations/device` | 创建设备预约 |
| GET | `/api/reservations/device/:deviceId` | 查询设备预约情况 |
| DELETE | `/api/reservations/:id` | 取消预约 |

### 4.3 设备相关

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/devices` | 获取所有设备列表及状态 |
| GET | `/api/devices/:id` | 获取设备详情 |
| GET | `/api/devices/billing` | 获取计费规则 |

### 4.4 展区相关

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/zones` | 获取所有展区信息 |
| GET | `/api/zones/:id` | 获取展区详情 |

### 4.5 管理员相关

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/api/admin/login` | 管理员登录 |
| PUT | `/api/admin/pricing` | 设置票价 |
| PUT | `/api/admin/zones/:id/status` | 开关展区 |
| PUT | `/api/admin/zones/:id/capacity` | 设置展区容量 |
| GET | `/api/admin/stats` | 获取运营统计数据 |

### 4.6 TypeScript 类型定义

```typescript
interface Zone {
  id: string;
  name: string;
  type: 'specimen' | 'livestock' | 'interactive';
  color: string;
  capacity: number;
  currentVisitors: number;
  isOpen: boolean;
  description: string;
}

interface Device {
  id: string;
  name: string;
  zoneId: string;
  status: 'available' | 'in-use' | 'reserved';
  billingRates: { duration: number; price: number }[];
  currentReservation?: DeviceReservation;
}

interface VisitorReservation {
  id: string;
  date: string;
  timeSlot: string;
  visitorName: string;
  visitorCount: number;
  code: string;
  status: 'active' | 'used' | 'cancelled';
}

interface DeviceReservation {
  id: string;
  deviceId: string;
  date: string;
  startTime: string;
  duration: number;
  price: number;
  status: 'active' | 'completed' | 'cancelled';
}

interface PricingConfig {
  id: string;
  date: string;
  type: 'weekday' | 'weekend' | 'holiday';
  adultPrice: number;
  childPrice: number;
  seniorPrice: number;
}

interface AdminUser {
  id: string;
  username: string;
  password: string;
}

interface TimeSlot {
  label: string;
  startTime: string;
  endTime: string;
  capacity: number;
  reserved: number;
  isAvailable: boolean;
}
```

## 5. 服务端架构图

```mermaid
graph LR
    Controller["控制器层"] --> Service["服务层"]
    Service --> Repository["数据访问层"]
    Repository --> DB["SQLite"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Zone" {
        string id PK
        string name
        string type
        string color
        integer capacity
        integer currentVisitors
        boolean isOpen
        string description
    }
    "Device" {
        string id PK
        string name
        string zoneId FK
        string status
    }
    "DeviceBilling" {
        string id PK
        string deviceId FK
        integer duration
        real price
    }
    "VisitorReservation" {
        string id PK
        string date
        string timeSlot
        string visitorName
        integer visitorCount
        string code
        string status
    }
    "DeviceReservation" {
        string id PK
        string deviceId FK
        string date
        string startTime
        integer duration
        real price
        string status
    }
    "PricingConfig" {
        string id PK
        string date
        string type
        real adultPrice
        real childPrice
        real seniorPrice
    }
    "AdminUser" {
        string id PK
        string username
        string password
    }
    "DailyCapacity" {
        string id PK
        string date
        integer maxCapacity
        integer reserved
    }
    "Zone" ||--o{ "Device" : "contains"
    "Device" ||--o{ "DeviceBilling" : "has"
    "Device" ||--o{ "DeviceReservation" : "has"
```

### 6.2 数据定义语言

```sql
CREATE TABLE zones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('specimen', 'livestock', 'interactive')),
  color TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 200,
  current_visitors INTEGER NOT NULL DEFAULT 0,
  is_open INTEGER NOT NULL DEFAULT 1,
  description TEXT
);

CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  zone_id TEXT NOT NULL REFERENCES zones(id),
  status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'in-use', 'reserved'))
);

CREATE TABLE device_billing (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL REFERENCES devices(id),
  duration INTEGER NOT NULL,
  price REAL NOT NULL
);

CREATE TABLE visitor_reservations (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_count INTEGER NOT NULL DEFAULT 1,
  code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'used', 'cancelled'))
);

CREATE TABLE device_reservations (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL REFERENCES devices(id),
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  duration INTEGER NOT NULL,
  price REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'completed', 'cancelled'))
);

CREATE TABLE pricing_config (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK(type IN ('weekday', 'weekend', 'holiday')),
  adult_price REAL NOT NULL DEFAULT 50,
  child_price REAL NOT NULL DEFAULT 25,
  senior_price REAL NOT NULL DEFAULT 30
);

CREATE TABLE admin_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL
);

CREATE TABLE daily_capacity (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  max_capacity INTEGER NOT NULL DEFAULT 500,
  reserved INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_visitor_reservations_date ON visitor_reservations(date);
CREATE INDEX idx_device_reservations_device_date ON device_reservations(device_id, date);
CREATE INDEX idx_pricing_config_date ON pricing_config(date);
CREATE INDEX idx_daily_capacity_date ON daily_capacity(date);
```
