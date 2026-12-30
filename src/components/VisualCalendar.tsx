import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Calendar as CalendarIcon, Edit2, Trash2, X, Check, ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

export interface ScheduledItem {
  id: string;
  date: string;
  time: string;
  topics: string;
  content: string;
}

interface VisualCalendarProps {
  items: ScheduledItem[];
  onUpdateItem: (item: ScheduledItem) => void;
  onDeleteItem: (id: string) => void;
}

export function VisualCalendar({ items, onUpdateItem, onDeleteItem }: VisualCalendarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editContent, setEditContent] = useState('');
  const [viewingItem, setViewingItem] = useState<ScheduledItem | null>(null);

  const handleEditClick = (item: ScheduledItem) => {
    setEditingId(item.id);
    setEditDate(item.date);
    setEditTime(item.time);
    setEditContent(item.content);
  };

  const handleSaveEdit = (item: ScheduledItem) => {
    onUpdateItem({
      ...item,
      date: editDate,
      time: editTime,
      content: editContent,
    });
    setEditingId(null);
  };

  // Sort items by date and time
  const sortedItems = [...items].sort((a, b) => {
    const dateA = new Date(`${a.date}T${a.time || '00:00'}`);
    const dateB = new Date(`${b.date}T${b.time || '00:00'}`);
    return dateA.getTime() - dateB.getTime();
  });

  return (
    <div className="bench-card p-6 sm:p-8 mt-8">
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-line">
        <CalendarIcon className="w-5 h-5 text-amber" />
        <h2 className="text-sm font-mono uppercase tracking-widest text-amber">Content Calendar</h2>
      </div>

      {sortedItems.length === 0 ? (
        <div className="text-center py-12 text-dim font-mono text-sm">
          No scheduled content. Use the "Schedule Post" button on generated content to add items here.
        </div>
      ) : (
        <div className="space-y-4">
          {sortedItems.map((item) => (
            <div key={item.id} className="border border-line rounded-lg bg-background p-4 flex flex-col md:flex-row gap-4">
              {editingId === item.id ? (
                <div className="flex-1 space-y-4">
                  <div className="flex gap-4">
                    <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="bg-line/20 border border-line rounded px-3 py-2 text-foreground focus:outline-none focus:border-amber text-sm font-mono" />
                    <input type="time" value={editTime} onChange={e => setEditTime(e.target.value)} className="bg-line/20 border border-line rounded px-3 py-2 text-foreground focus:outline-none focus:border-amber text-sm font-mono" />
                  </div>
                  <textarea 
                    value={editContent} 
                    onChange={e => setEditContent(e.target.value)}
                    className="w-full h-32 bg-line/20 border border-line rounded p-3 text-foreground font-mono text-sm focus:outline-none focus:border-amber"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleSaveEdit(item)} className="px-4 py-2 bg-amber text-black font-bold uppercase tracking-widest text-xs rounded hover:bg-amber-glow transition-colors flex items-center gap-2">
                      <Check className="w-4 h-4" /> Save
                    </button>
                    <button onClick={() => setEditingId(null)} className="px-4 py-2 border border-line text-foreground font-bold uppercase tracking-widest text-xs rounded hover:bg-line transition-colors flex items-center gap-2">
                      <X className="w-4 h-4" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-32 flex-shrink-0 flex flex-col gap-1 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setViewingItem(item)}>
                    <div className="text-xs font-mono uppercase tracking-widest text-dim">{item.date}</div>
                    <div className="text-lg font-bold text-amber">{item.time || 'TBD'}</div>
                  </div>
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setViewingItem(item)}>
                    <h3 className="font-bold text-foreground truncate mb-1">{item.topics}</h3>
                    <p className="text-sm font-mono text-dim line-clamp-2">{item.content.substring(0, 150)}...</p>
                  </div>
                  <div className="flex flex-row md:flex-col gap-2 flex-shrink-0 justify-end md:justify-start">
                    <button onClick={() => handleEditClick(item)} className="p-2 text-dim hover:text-teal bg-line/20 rounded hover:bg-line/40 transition-colors" title="Edit">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDeleteItem(item.id)} className="p-2 text-dim hover:text-red-400 bg-line/20 rounded hover:bg-line/40 transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Viewing Modal */}
      {viewingItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setViewingItem(null)} />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-2xl max-h-[80vh] flex flex-col bg-background border border-line shadow-2xl rounded-lg font-mono"
          >
            <div className="flex justify-between items-center p-6 border-b border-line shrink-0">
              <div>
                <h2 className="text-lg font-display uppercase tracking-widest text-amber truncate">{viewingItem.topics}</h2>
                <div className="text-xs text-dim mt-1">{viewingItem.date} @ {viewingItem.time}</div>
              </div>
              <button onClick={() => setViewingItem(null)} className="p-2 text-dim hover:text-white bg-line/20 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto prose prose-invert max-w-none prose-headings:font-display prose-headings:text-amber prose-a:text-teal hover:prose-a:text-amber-glow prose-strong:text-foreground prose-p:font-mono prose-li:font-mono prose-hr:border-line">
              <ReactMarkdown>{viewingItem.content}</ReactMarkdown>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
