// 主机配置初始化数据
export const INITIAL_DATA = {
  nickname: '',
  group_code: '',
  host: 'www.baidu.com',
  port: 80,
  remote_host: 'http://www.baidu.com',
  remote_ip: '127.0.0.1',
  remote_port: 81,
  ssl: '0',
  remote_system: "默认",
  remote_app: "默认",
  guard_status: '',
  remarks: '',
  defense_json: '{"bot":1,"sqli":1,"xss":1,"scan":1,"rce":1,"sensitive":1,"traversal":1,"owaspset":0}',
  healthy_json: '{"is_enable_healthy":1,"fail_count":3,"success_count":3,"response_time":60,"check_method":"GET","check_path":"/","expected_codes":"200,"}',
  captcha_json: '{"is_enable_captcha":0,"path_prefix":"","exclude_urls":[],"expire_time":24,"engine_type":"traditional","cap_js_config":{"challengeCount":50,"challengeSize":32,"challengeDifficulty":4,"expiresMs":600000,"infoTitle":{"en":"","zh":"","ru":"Проверка безопасности"},"infoText":{"en":"","zh":"","ru":"Пожалуйста, пройдите проверку, чтобы продолжить"}}}',
  start_status: '0',
  exclude_url_log: '',
  exclude_ip_log: '',
  is_enable_load_balance: '0',
  load_balance_stage: '1',
  unrestricted_port: '0',
  bind_ssl_id: '',
  auto_jump_https: '0',
  disable_http2: '0',//对外HTTP/2开关 0启用(默认) 1关闭(该站点只走http/1.1,兼容原生WebSocket客户端)
  expiration_info: '',//仅对ssl前端处理
  bind_more_host: '',//多域名情况
  is_trans_back_domain: "0",//是否传递后端域名
  bind_more_port: '',//多端口情况
  is_enable_http_auth_base: "0",//是否激活Http Auth Base认证
  http_auth_base_type: "authorization",//认证类型 authorization(默认Basic Auth) custom(自定义页面)
  http_auth_path_prefix: "",//HTTP认证路径前缀，空值时使用默认路径或后端自动生成
  response_time_out: "60",//响应超时时间单位秒
  is_enable_response_buffering: "1",//响应缓冲 1开启(默认) 0关闭(类似 nginx proxy_buffering off)
  insecure_skip_verify: "0",//是否跳过后端https证书有效性验证
  anti_leech_json: '{"is_enable_anti_leech":0,"file_types":"gif|jpg|jpeg|png|bmp|swf","valid_referers":"none;server_names","action":"block","redirect_url":""}', // 新增防盗链配置
  cache_json: '{"is_enable_cache":0,"cache_location":"memory","cache_dir":"./data/cache","max_file_size_mb":0,"max_memory_size_mb":0}', // 新增缓存配置
  response_compress_json: '{"is_enable":0,"prefer":"zstd_first","min_length":256,"include_types":"","include_extensions":"","exclude_extensions":"","exclude_paths":"","compress_when_static_assist":0}',
  cookie_security_json: '{"is_enable":0,"http_only":1,"secure":2,"same_site":"Lax","exclude_cookies":""}',
  csrf_json: '{"is_enable":0,"protect_methods":"POST,PUT,DELETE,PATCH","allowed_origins":"","allow_empty_ref":1,"exclude_paths":""}',
  access_json: '{"mode":0,"exclude_paths":"","require_otp":0,"unauth_action":"","allow_ip_group_code":""}',
  tamper_json: '{"is_enable":0,"action":"replace","max_size_kb":1024}',
  upload_security_json: '{"is_enable":0,"check_ext":0,"ext_blacklist":"","check_content":0,"check_magic":0,"check_size":0,"max_size_kb":10240,"over_limit_action":"block","include_paths":"","exclude_paths":""}',
  static_site_json: '{"is_enable_static_site":0,"static_site_path":"","static_site_prefix":"/","sensitive_paths":"/etc/passwd,/etc/shadow,/etc/group,/etc/gshadow,/etc/hosts,/etc/hostname,/etc/resolv.conf,/etc/ssh/,/var/log/,/.ssh/,/.bash_history,/.profile,/.bashrc,/etc/crontab,/var/spool/cron/,/etc/apache2/,/etc/nginx/,/etc/httpd/,/var/www/,/usr/share/,/var/tmp/,/var/run/,c:\\windows\\,c:\\program files\\,c:\\program files (x86)\\,c:\\users\\,c:\\documents and settings\\,c:\\windows\\system32\\,c:\\windows\\syswow64\\,c:\\boot.ini,c:\\autoexec.bat,c:\\config.sys,\\windows\\,\\program files\\,\\program files (x86)\\,\\users\\,\\documents and settings\\,\\windows\\system32\\,\\windows\\syswow64\\,boot.ini,autoexec.bat,config.sys,ntuser.dat,pagefile.sys,hiberfil.sys,swapfile.sys","sensitive_extensions":"key,.pem,.crt,.p12,.pfx,.jks,.bak,.backup,.old,.orig,.save,.sql,.db,.sqlite,.mdb,.env,.htaccess,.htpasswd,.git,.svn,.hg,.bzr,.DS_Store,Thumbs.db,desktop.ini,.tmp,.temp,.lock,.pid","allowed_extensions":".html,.htm,.css,.js,.json,.png,.jpg,.jpeg,.gif,.svg,.ico,.webp,.pdf,.txt,.md,.xml,.woff,.woff2,.ttf,.eot,.mp4,.webm,.ogg,.mp3,.wav,.zip,.tar,.gz,.rar","sensitive_patterns":"(?i)\\.git(/|\\\\),(?i)\\.svn(/|\\\\),(?i)\\.env,(?i)database\\.(php|xml|json|yaml|yml),(?i)(backup|dump|export)\\.(sql|db|tar|zip|gz),(?i)(id_rsa|id_dsa|id_ecdsa|id_ed25519),(?i)\\.ssh(/|\\\\).*,(?i)(access|error|debug)\\.log,(?i)web\\.config,(?i)phpinfo\\.php","security_headers":[]}', // 新增静态网站配置
  default_encoding: "auto",//默认编码 utf-8 或者 gbk auto字符串自动选择 
  log_only_mode: "0",//仅记录模式 1 启动仅记录模式 0 关闭仅记录模式
  ip_mode: "nic", // IP提取模式: nic 网卡 | proxy 代理头
  transport_json: '{"max_idle_conns":0,"max_idle_conns_per_host":0,"max_conns_per_host":0,"idle_conn_timeout":0,"tls_handshake_timeout":0,"expect_continue_timeout":0}', //Transport配置 json
  custom_headers_json: '{"is_enable_custom_headers":0,"headers":[]}', //自定义头信息配置 json
};

// SSL配置初始化数据
export const INITIAL_SSL_DATA = {
  cert_content: '',
  key_content: '',
  cert_path: '',
  key_path: '',
};

// 健康检测配置初始化数据
export const INITIAL_HEALTHY = {
  is_enable_healthy: "1",
  fail_count: "3",
  success_count: "3",
  response_time: "5",
  check_method: 'GET',
  check_path: '/',
  expected_codes: '200,',
};

// 验证码配置初始化数据
export const INITIAL_CAPTCHA = {
  is_enable_captcha: '0',
  path_prefix: '', // 验证码路径前缀，空值时后端自动生成
  exclude_urls: "",
  expire_time: 24,
  engine_type: 'traditional', // 新增：验证码引擎类型
  cap_js_config: { // 新增：capJS工作量证明配置
    challengeCount: 50,
    challengeSize: 32,
    challengeDifficulty: 4,
    expiresMs: 600000,
    infoTitle: {
      en: "",
      zh: "",
      ru: "Проверка безопасности"
    },
    infoText: {
      en: "",
      zh: "",
      ru: "Пожалуйста, пройдите проверку, чтобы продолжить"
    }
  }
};

// 防盗链配置初始化数据
export const INITIAL_ANTILEECH = {
  is_enable_anti_leech: '0',
  file_types: 'gif|jpg|jpeg|png|bmp|swf',
  valid_referers: 'none;server_names;',
  action: 'block',
  redirect_url: ''
};
// 缓存配置初始化数据
export const INITIAL_CACHE = {
  is_enable_cache: "0",
  cache_location: "memory",
  cache_dir: "./data/cache",
  max_file_size_mb: "0",
  max_memory_size_mb: "0"
};

// 网站密码访问的会话时效与保护范围配置初始化数据。
// 这些默认值必须与后端 model.DecodeHttpAuthConfig 的空值兜底逐条一致：
// 1440 分钟(24小时) + 不启用空闲超时 + 绑定登录IP + 整站保护，也就是加这套配置之前的既有行为。
export const INITIAL_HTTP_AUTH = {
  session_ttl: "1440",
  idle_timeout: "0",
  bind_ip: "1",
  path_scope: "all",
  paths: "",
  bypass_ip_group: ""
};

// 静态站点安全响应头默认值（留空 header_value 则该项使用系统内置默认值）
export const DEFAULT_STATIC_SECURITY_HEADERS = [
  { header_name: 'X-Content-Type-Options',  header_value: 'nosniff' },
  { header_name: 'X-Frame-Options',         header_value: 'DENY' },
  { header_name: 'X-XSS-Protection',        header_value: '1; mode=block' },
  { header_name: 'Referrer-Policy',         header_value: 'strict-origin-when-cross-origin' },
  { header_name: 'Content-Security-Policy', header_value: "default-src 'self' 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src 'self'; media-src 'self'; object-src 'none'" },
  { header_name: 'Cache-Control',           header_value: 'public, max-age=3600' },
];

// 静态网站配置初始化数据
export const INITIAL_STATIC_SITE = {
  is_enable_static_site: "0",
  static_site_path: "",
  static_site_prefix: "/",
  sensitive_paths: "/etc/passwd,/etc/shadow,/etc/group,/etc/gshadow,/etc/hosts,/etc/hostname,/etc/resolv.conf,/etc/ssh/,/var/log/,/.ssh/,/.bash_history,/.profile,/.bashrc,/etc/crontab,/var/spool/cron/,/etc/apache2/,/etc/nginx/,/etc/httpd/,/var/www/,/usr/share/,/var/tmp/,/var/run/,c:\\windows\\,c:\\program files\\,c:\\program files (x86)\\,c:\\users\\,c:\\documents and settings\\,c:\\windows\\system32\\,c:\\windows\\syswow64\\,c:\\boot.ini,c:\\autoexec.bat,c:\\config.sys,\\windows\\,\\program files\\,\\program files (x86)\\,\\users\\,\\documents and settings\\,\\windows\\system32\\,\\windows\\syswow64\\,boot.ini,autoexec.bat,config.sys,ntuser.dat,pagefile.sys,hiberfil.sys,swapfile.sys",
  sensitive_extensions: ".key,.pem,.crt,.p12,.pfx,.jks,.bak,.backup,.old,.orig,.save,.sql,.db,.sqlite,.mdb,.env,.htaccess,.htpasswd,.git,.svn,.hg,.bzr,.DS_Store,Thumbs.db,desktop.ini,.tmp,.temp,.lock,.pid",
  allowed_extensions: ".html,.htm,.css,.js,.json,.png,.jpg,.jpeg,.gif,.svg,.ico,.webp,.pdf,.txt,.md,.xml,.woff,.woff2,.ttf,.eot,.mp4,.webm,.ogg,.mp3,.wav,.zip,.tar,.gz,.rar",
  sensitive_patterns: "(?i)\\.git(/|\\\\),(?i)\\.svn(/|\\\\),(?i)\\.env,(?i)database\\.(php|xml|json|yaml|yml),(?i)(backup|dump|export)\\.(sql|db|tar|zip|gz),(?i)(id_rsa|id_dsa|id_ecdsa|id_ed25519),(?i)\\.ssh(/|\\\\).*,(?i)(access|error|debug)\\.log,(?i)web\\.config,(?i)phpinfo\\.php",
  security_headers: [...DEFAULT_STATIC_SECURITY_HEADERS]
};
// Transport配置初始化数据
export const INITIAL_TRANSPORT = {
  max_idle_conns: "0",
  max_idle_conns_per_host: "0",
  max_conns_per_host: "0",
  idle_conn_timeout: "0",
  tls_handshake_timeout: "0",
  expect_continue_timeout: "0",
  sni_mode: "auto",
  sni_host: "",
  enable_grpc: "0",
  grpc_backend_mode: "auto",
};

// 响应压缩（反代 Gzip/Brotli）
export const INITIAL_RESPONSE_COMPRESS = {
  is_enable: "0",
  prefer: "br_first",
  min_length: "256",
  include_types: "",
  include_extensions: "",
  exclude_extensions: "",
  exclude_paths: "",
  compress_when_static_assist: "0",
};

// Cookie 安全保护初始化数据（字符串值便于 t-radio/t-select 绑定）
export const INITIAL_COOKIE_SECURITY = {
  is_enable: "0",
  http_only: "1",
  secure: "2",
  same_site: "Lax",
  exclude_cookies: "",
};

// 网页防篡改初始化数据（is_enable 为字符串便于 t-radio 绑定；max_size_kb 为数字）
export const INITIAL_TAMPER = {
  is_enable: "0",
  action: "replace",
  max_size_kb: 1024,
};

// 文件上传内容检测初始化数据（开关类为字符串便于 t-radio 绑定）
export const INITIAL_UPLOAD_SECURITY = {
  is_enable: "0",
  check_ext: "0",
  ext_blacklist: "",
  check_content: "0",
  check_magic: "0",
  check_size: "0",
  max_size_kb: 10240,
  over_limit_action: "block",
  include_paths: "",
  exclude_paths: "",
};

// CSRF 防护初始化数据（is_enable/allow_empty_ref 为字符串便于 t-radio 绑定；protect_methods 为数组便于 t-checkbox-group 绑定）
// 统一访问认证(Access 模式)站点级配置初始化数据
// mode 用字符串："0" 继承全局 / "1" 强制开启 / "2" 强制关闭。
// 用字符串是因为 TDesign 的 t-radio 是严格比较，数字 0 匹配不上 value="0"。
export const INITIAL_ACCESS = {
  mode: "0",
  exclude_paths: "",
  require_otp: "0",
  unauth_action: "",
  allow_ip_group_code: "",
  // 跨源(CORS)：留空=沿用全局配置，填 "-" =本站点显式关闭跨源
  cors_allow_origins: "",
  cors_allow_methods: "",
  cors_allow_headers: "",
  cors_max_age: 0,
};

export const INITIAL_CSRF = {
  is_enable: "0",
  protect_methods: ["POST", "PUT", "DELETE", "PATCH"],
  allowed_origins: "",
  allow_empty_ref: "1",
  exclude_paths: "",
};

// 自定义头信息配置初始化数据
export const INITIAL_CUSTOM_HEADERS = {
  is_enable_custom_headers: "0",
  headers: []
};

// 自定义响应头信息配置初始化数据
export const INITIAL_CUSTOM_RESPONSE_HEADERS = {
  is_enable_custom_headers: "0",
  rules: []
};
