-- 埋点查询索引：按事件名+时间过滤（日活/时段），按设备查活跃天数
CREATE INDEX IF NOT EXISTS idx_events_name_created ON events(name, created_at);
CREATE INDEX IF NOT EXISTS idx_events_token_created ON events(token_id, created_at);
