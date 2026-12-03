// ===== 云开发配置（可选，暂未启用） =====
const CLOUD_ENV_ID = '';

// ===== 远程后端地址（可选） =====
// 留空 = 与页面同源（本地 python run_demo.py 时自动走 /api）
// 纯静态托管（GitHub Pages）时探测失败会自动降级为浏览器 localStorage
const API_BASE = '';

// ===== 管理员密码（仅静态本地模式使用） =====
const ADMIN_PASSWORD = 'admin123';

// ===== 数据库集合名（云开发用） =====
const COLLECTION_NAME = 'self_eval';
const ADMIN_COLLECTION = 'admins';
const CONFIG_COLLECTION = 'app_config';

// ===== 浏览器本地存储 Key =====
const SUBMITTER_ID_KEY = 'eval_submitter_id';
const ADMIN_AUTH_KEY = 'eval_admin_auth';
const LOCAL_RECORDS_KEY = 'eval_records';
