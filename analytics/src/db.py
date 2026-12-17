import json
import psycopg2
from psycopg2.extras import RealDictCursor
from config import DATABASE_URL

def get_db_connection():
    """Establish and return a database connection."""
    return psycopg2.connect(DATABASE_URL)

def fetch_active_reports(conn=None):
    """Fetch all non-rejected reports with coordinates and category metadata."""
    should_close = False
    if conn is None:
        conn = get_db_connection()
        should_close = True

    try:
        cur = conn.cursor(cursor_factory=RealDictCursor)
        query = """
            SELECT 
                r.id,
                r.title,
                r.description,
                r.category_id,
                c.name as category_name,
                c.priority_weight,
                ST_X(r.location) as longitude,
                ST_Y(r.location) as latitude,
                r.confirmation_count,
                r.priority_score,
                r.status,
                r.created_at
            FROM reports r
            JOIN categories c ON r.category_id = c.id
            WHERE r.status NOT IN ('rejected', 'resolved')
            ORDER BY r.created_at DESC;
        """
        cur.execute(query)
        reports = cur.fetchall()
        cur.close()
        return reports
    finally:
        if should_close:
            conn.close()

def save_analytics_result(region: str, payload: dict, period_days: int = 30):
    """Insert computed analytics output into analytics_results table."""
    conn = get_db_connection()
    try:
        cur = conn.cursor(cursor_factory=RealDictCursor)
        query = """
            INSERT INTO analytics_results (region, period_start, period_end, value_json)
            VALUES (%s, (CURRENT_DATE - (%s * INTERVAL '1 day'))::date, CURRENT_DATE, %s)
            RETURNING id, computed_at;
        """
        cur.execute(query, (region, period_days, json.dumps(payload)))
        result = cur.fetchone()
        conn.commit()
        cur.close()
        return result
    finally:
        conn.close()
