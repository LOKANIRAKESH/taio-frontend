import React from 'react';
import { format } from 'date-fns';
import { FiCheckCircle, FiClock, FiUser } from 'react-icons/fi';
import { getStatusLabel, getStatusIcon } from '../../utils/orderStatus';

const OrderTimeline = ({ timeline, currentStatus }) => {
  // Sort timeline by timestamp (newest first)
  const sortedTimeline = [...timeline].sort((a, b) => 
    new Date(b.timestamp) - new Date(a.timestamp)
  );

  return (
    <div className="space-y-4">
      {sortedTimeline.map((step, index) => {
        const isCompleted = new Date(step.timestamp) <= new Date();
        const isActive = step.status === currentStatus;
        
        return (
          <div key={`${step.status}-${step.timestamp}`} className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              {isCompleted ? (
                <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                  <FiCheckCircle className="text-white" size={20} />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  <FiClock className="text-gray-500" size={20} />
                </div>
              )}
            </div>
            <div className="flex-1 pb-4 border-b border-gray-200 last:border-0">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center">
                    <span className="text-lg mr-2">{getStatusIcon(step.status)}</span>
                    <p className={`font-semibold ${isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                      {getStatusLabel(step.status)}
                      {isActive && (
                        <span className="ml-2 badge badge-warning text-xs">Current</span>
                      )}
                    </p>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {format(new Date(step.timestamp), 'MMM dd, yyyy h:mm a')}
                  </p>
                  {step.notes && (
                    <p className="text-sm text-gray-600 mt-1 italic">
                      {step.notes}
                    </p>
                  )}
                  {step.userId && (
                    <p className="text-xs text-gray-500 mt-1 flex items-center">
                      <FiUser className="mr-1" size={12} />
                      Updated by user
                    </p>
                  )}
                </div>
                {isCompleted && (
                  <span className="badge badge-success text-xs">Completed</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default OrderTimeline;