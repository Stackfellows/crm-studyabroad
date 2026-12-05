# Components & Interactions
Shared components: AppShell, Sidebar, Topbar, DemoBanner, PageHeader, KpiCard, StatusBadge, DataTable, FilterBar, SearchInput, Drawer, Dialog, ConfirmDialog, FormField, KanbanBoard, TaskCard, ActivityTimeline, NotificationPanel, Toast, ChartCard, WhatsAppPreview, AIInsightCard.

Interactions: create/edit lead; assign and convert; create student/application/task/visitor; move task state; update visitor queue; convert visitor to lead; check in/out; issue/return asset; record partial payment and preview demo receipt; preview WhatsApp only; run local AI suggestion and optionally create review task; mark notification read; reset demo.

Persist demo state under versioned localStorage key with seed fallback on parse error. Reset requires confirmation. Production must not use localStorage as source of truth. Accessible dialogs, focus management, keyboard controls, clear validation and empty/error states.
