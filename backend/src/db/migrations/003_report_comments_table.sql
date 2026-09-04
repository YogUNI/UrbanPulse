-- ============================================================================
-- 003_report_comments_table.sql - COMMUNITY DISCUSSION & FIELD UPDATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS report_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for fast retrieval of comments by report ordered by time
CREATE INDEX IF NOT EXISTS idx_report_comments_report_id ON report_comments (report_id);
CREATE INDEX IF NOT EXISTS idx_report_comments_created_at ON report_comments (created_at ASC);
