/**
 * Order Status Utility
 * Handles status display, colors, and messages for the new order lifecycle
 */

// Status display labels
export const getStatusLabel = (status) => {
  const statusLabels = {
    // Legacy statuses
    'pending': 'Yet to Confirm',
    'accepted': 'Accepted',
    'confirmed': 'Confirmed',
    'in-progress': 'In Progress',
    'ready': 'Ready',
    'delivered': 'Delivered',
    'cancelled': 'Cancelled',
    'refunded': 'Refunded',
    
    // New lifecycle statuses
    'inquiry_created': 'Inquiry Created',
    'quote_sent': 'Quote Sent',
    'quote_accepted': 'Quote Accepted',
    'design_confirmed': 'Design Confirmed',
    'advance_paid': 'Advance Paid',
    'materials_ready': 'Materials Ready',
    'in_production': 'In Production',
    'fitting_scheduled': 'Fitting Scheduled',
    'alteration_in_progress': 'Alteration in Progress',
    'fit_approved': 'Fit Approved',
    'ready_for_delivery': 'Ready for Delivery',
    'balance_paid': 'Balance Paid',
    'delivered': 'Delivered',
    'post_delivery_alteration': 'Post-Delivery Alteration',
    'order_closed': 'Order Closed',
    
    // Exception states
    'cancelled_by_customer': 'Cancelled by Customer',
    'cancelled_by_tailor': 'Cancelled by Tailor',
    'on_hold': 'On Hold',
    'refund_initiated': 'Refund Initiated',
    'refund_completed': 'Refund Completed'
  };
  
  return statusLabels[status] || status.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

// Status badge colors
export const getStatusColor = (status) => {
  const statusColors = {
    // Active/In Progress
    'inquiry_created': 'warning',
    'quote_sent': 'info',
    'quote_accepted': 'info',
    'design_confirmed': 'primary',
    'advance_paid': 'success',
    'materials_ready': 'primary',
    'in_production': 'primary',
    'fitting_scheduled': 'info',
    'alteration_in_progress': 'warning',
    'fit_approved': 'success',
    'ready_for_delivery': 'success',
    'balance_paid': 'success',
    
    // Completed
    'delivered': 'success',
    'order_closed': 'success',
    
    // Cancelled/Error
    'cancelled_by_customer': 'danger',
    'cancelled_by_tailor': 'danger',
    'cancelled': 'danger',
    'on_hold': 'warning',
    'refund_initiated': 'warning',
    'refund_completed': 'info',
    
    // Legacy
    'pending': 'warning',
    'accepted': 'info',
    'confirmed': 'info',
    'in-progress': 'primary',
    'ready': 'success',
    'refunded': 'info'
  };
  
  return statusColors[status] || 'warning';
};

// Status messages for notifications
export const getStatusMessage = (status) => {
  const statusMessages = {
    'inquiry_created': '📝 Your inquiry has been created',
    'quote_sent': '💰 Tailor has sent you a quote',
    'quote_accepted': '✅ Quote accepted',
    'design_confirmed': '🎨 Design confirmed',
    'advance_paid': '💳 Advance payment received',
    'materials_ready': '📦 Materials are ready',
    'in_production': '👔 Tailor has started working on your order',
    'fitting_scheduled': '📅 Fitting appointment scheduled',
    'alteration_in_progress': '✂️ Alterations in progress',
    'fit_approved': '✅ Fit approved',
    'ready_for_delivery': '📦 Your order is ready for delivery',
    'balance_paid': '💳 Final payment received',
    'delivered': '🎊 Order delivered successfully!',
    'order_closed': '✅ Order completed',
    'cancelled_by_customer': '❌ Order cancelled by you',
    'cancelled_by_tailor': '❌ Order cancelled by tailor',
    'on_hold': '⏸️ Order is on hold',
    'refund_initiated': '🔄 Refund process started',
    'refund_completed': '✅ Refund completed',
    
    // Legacy
    'accepted': '🎉 Your order has been accepted!',
    'confirmed': '✅ Order confirmed by tailor',
    'in-progress': '👔 Tailor has started working on your order',
    'ready': '📦 Your order is ready for delivery',
    'cancelled': '❌ Order has been cancelled'
  };
  
  return statusMessages[status] || `Order status updated to: ${getStatusLabel(status)}`;
};

// Check if order is in active state
export const isActiveStatus = (status) => {
  const activeStatuses = [
    'inquiry_created',
    'quote_sent',
    'quote_accepted',
    'design_confirmed',
    'advance_paid',
    'materials_ready',
    'in_production',
    'fitting_scheduled',
    'alteration_in_progress',
    'fit_approved',
    'ready_for_delivery',
    'balance_paid',
    'on_hold',
    // Legacy
    'pending',
    'accepted',
    'confirmed',
    'in-progress'
  ];
  
  return activeStatuses.includes(status);
};

// Check if order is completed
export const isCompletedStatus = (status) => {
  return ['delivered', 'order_closed', 'refund_completed'].includes(status);
};

// Check if order is cancelled
export const isCancelledStatus = (status) => {
  return ['cancelled', 'cancelled_by_customer', 'cancelled_by_tailor'].includes(status);
};

// Check if order can be cancelled
export const canCancelOrder = (status) => {
  const nonCancellableStatuses = [
    'delivered',
    'order_closed',
    'refund_completed',
    'cancelled_by_customer',
    'cancelled_by_tailor',
    'cancelled'
  ];
  
  return !nonCancellableStatuses.includes(status);
};

// Get status icon
export const getStatusIcon = (status) => {
  const icons = {
    'inquiry_created': '📝',
    'quote_sent': '💰',
    'quote_accepted': '✅',
    'design_confirmed': '🎨',
    'advance_paid': '💳',
    'materials_ready': '📦',
    'in_production': '👔',
    'fitting_scheduled': '📅',
    'alteration_in_progress': '✂️',
    'fit_approved': '✅',
    'ready_for_delivery': '📦',
    'balance_paid': '💳',
    'delivered': '🎊',
    'order_closed': '✅',
    'cancelled_by_customer': '❌',
    'cancelled_by_tailor': '❌',
    'on_hold': '⏸️',
    'refund_initiated': '🔄',
    'refund_completed': '✅'
  };
  
  return icons[status] || '📋';
};

