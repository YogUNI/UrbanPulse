import { Router } from 'express';
import { AuthController } from '../controllers/authController.js';
import { CategoryController } from '../controllers/categoryController.js';
import { ReportController } from '../controllers/reportController.js';
import { UserController } from '../controllers/userController.js';
import { AnalyticsController } from '../controllers/analyticsController.js';
import { NotificationController } from '../controllers/notificationController.js';
import { CommentController } from '../controllers/commentController.js';
import { TestimonialController } from '../controllers/testimonialController.js';
import { authenticateJwt, authorizeRoles } from '../middleware/auth.js';

const router = Router();

// ============================================================================
// 8.1 AUTH ROUTES
// ============================================================================
router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);
router.get('/auth/me', authenticateJwt, AuthController.getMe);

// ============================================================================
// 8.2 USERS & PROFILE MANAGEMENT ROUTES
// ============================================================================
router.get('/users', authenticateJwt, authorizeRoles('admin'), UserController.getUsers);
router.patch('/users/:id/role', authenticateJwt, authorizeRoles('admin'), UserController.updateUserRole);
router.patch('/users/:id/ban', authenticateJwt, authorizeRoles('admin'), UserController.toggleBanUser);
router.patch('/users/profile/update', authenticateJwt, UserController.updateProfile);


// ============================================================================
// 8.3 CATEGORY ROUTES
// ============================================================================
router.get('/categories', CategoryController.getAll);
router.post('/categories', authenticateJwt, authorizeRoles('admin'), CategoryController.create);
router.patch('/categories/:id', authenticateJwt, authorizeRoles('admin'), CategoryController.update);

// ============================================================================
// 8.4 REPORT ROUTES (Core GIS System)
// ============================================================================
router.post('/reports', authenticateJwt, authorizeRoles('citizen', 'admin'), ReportController.createReport);
router.get('/reports', ReportController.getReports);
router.get('/reports/mine', authenticateJwt, authorizeRoles('citizen'), ReportController.getMyReports);
router.get('/reports/assigned', authenticateJwt, authorizeRoles('officer'), ReportController.getAssignedReports);
router.get('/reports/:id', ReportController.getReportById);
router.get('/reports/:id/history', ReportController.getReportHistory);
router.patch('/reports/:id', authenticateJwt, authorizeRoles('citizen'), ReportController.updateReport);
router.delete('/reports/:id', authenticateJwt, authorizeRoles('citizen'), ReportController.deleteReport);

// Community Discussion & Field Comments
router.get('/reports/:id/comments', CommentController.getCommentsByReport);
router.post('/reports/:id/comments', authenticateJwt, CommentController.addComment);

// Citizen Actions (Confirm / Deny)
router.post('/reports/:id/confirm', authenticateJwt, authorizeRoles('citizen', 'admin'), ReportController.confirmReport);
router.post('/reports/:id/deny', authenticateJwt, authorizeRoles('citizen', 'admin'), ReportController.denyReport);

// Admin Actions (Verify, Reject, Override, Assign Officer)
router.patch('/reports/:id/verify', authenticateJwt, authorizeRoles('admin'), ReportController.verifyReport);
router.patch('/reports/:id/reject', authenticateJwt, authorizeRoles('admin'), ReportController.rejectReport);
router.patch('/reports/:id/override-verify', authenticateJwt, authorizeRoles('admin'), ReportController.emergencyOverrideVerify);
router.patch('/reports/:id/assign', authenticateJwt, authorizeRoles('admin'), ReportController.assignOfficer);

// Officer Action (Status transition: in_progress -> resolved with notes & photos)
router.patch('/reports/:id/status', authenticateJwt, authorizeRoles('officer'), ReportController.updateOfficerStatus);

// ============================================================================
// 8.5 ANALYTICS ROUTES (Admin)
// ============================================================================
router.get('/analytics/summary', authenticateJwt, authorizeRoles('admin'), AnalyticsController.getSummary);
router.get('/analytics/trends', authenticateJwt, authorizeRoles('admin'), AnalyticsController.getTrends);
router.get('/analytics/hotspots', authenticateJwt, authorizeRoles('admin', 'citizen', 'officer'), AnalyticsController.getHotspots);
router.get('/analytics/regions', authenticateJwt, authorizeRoles('admin'), AnalyticsController.getRegions);

// ── AI-powered endpoints (Python FastAPI microservice proxy) ─────────────────
router.get('/analytics/ai/health', authenticateJwt, authorizeRoles('admin'), AnalyticsController.pythonHealth);
router.post('/analytics/ai/cluster', authenticateJwt, authorizeRoles('admin'), AnalyticsController.runClustering);
router.post('/analytics/ai/predict-risk', authenticateJwt, authorizeRoles('admin', 'officer', 'citizen'), AnalyticsController.predictRisk);
router.post('/analytics/ai/optimize-route', authenticateJwt, authorizeRoles('admin', 'officer'), AnalyticsController.optimizeRoute);
router.post('/analytics/ai/classify-report', authenticateJwt, authorizeRoles('admin', 'officer', 'citizen'), AnalyticsController.classifyReport);
router.get('/analytics/ai/heatmap', authenticateJwt, authorizeRoles('admin', 'officer', 'citizen'), AnalyticsController.getAIHeatmap);

// ============================================================================
// 8.6 NOTIFICATION ROUTES (All authenticated users)
// ============================================================================
router.get('/notifications', authenticateJwt, NotificationController.getMyNotifications);
router.patch('/notifications/:id/read', authenticateJwt, NotificationController.markAsRead);
router.patch('/notifications/read-all', authenticateJwt, NotificationController.markAllAsRead);

// ============================================================================
// 8.7 TESTIMONIALS / SUARA WARGA ROUTES (Public + Admin CRUD)
// ============================================================================
router.get('/testimonials', TestimonialController.getPublic);
router.get('/testimonials/all', authenticateJwt, authorizeRoles('admin'), TestimonialController.getAllAdmin);
router.post('/testimonials', authenticateJwt, authorizeRoles('admin'), TestimonialController.create);
router.patch('/testimonials/:id', authenticateJwt, authorizeRoles('admin'), TestimonialController.update);
router.delete('/testimonials/:id', authenticateJwt, authorizeRoles('admin'), TestimonialController.remove);

export default router;
