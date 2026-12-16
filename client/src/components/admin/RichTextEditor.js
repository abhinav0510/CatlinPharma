"use client";

import React, { useRef, useEffect } from 'react';

const RichTextEditor = ({ value, onChange, placeholder, name }) => {
  const editorRef = useRef(null);
  
  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML && document.activeElement !== editorRef.current) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange({
        target: {
          name: name,
          value: editorRef.current.innerHTML
        }
      });
    }
  };

  const executeCommand = (command, e) => {
    e.preventDefault();
    document.execCommand(command, false, null);
    editorRef.current.focus();
    handleInput();
  };

  return (
    <div className="border border-[#CBD5E1] rounded-xl overflow-hidden flex flex-col bg-white focus-within:ring-1 focus-within:ring-secondary focus-within:border-secondary transition-all">
      <div className="flex gap-1 p-2 border-b border-[#E2E8F0] bg-[#FAFBFD] flex-wrap items-center">
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('bold', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155] font-bold text-sm" 
          title="Bold"
        >
          B
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('italic', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155] italic font-serif text-sm" 
          title="Italic"
        >
          I
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('underline', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155] underline text-sm mr-2" 
          title="Underline"
        >
          U
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => {
            e.preventDefault();
            const url = prompt('Enter link URL (e.g., https://example.com):');
            if (url) {
              document.execCommand('createLink', false, url);
              editorRef.current.focus();
              handleInput();
            }
          }} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155]" 
          title="Insert Link"
        >
          <span className="material-symbols-outlined text-base">link</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('unlink', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155] mr-2" 
          title="Remove Link"
        >
          <span className="material-symbols-outlined text-base">link_off</span>
        </button>
        
        {/* Alignment */}
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyLeft', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155]" 
          title="Align Left"
        >
          <span className="material-symbols-outlined text-base">format_align_left</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyCenter', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155]" 
          title="Align Center"
        >
          <span className="material-symbols-outlined text-base">format_align_center</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyRight', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155]" 
          title="Align Right"
        >
          <span className="material-symbols-outlined text-base">format_align_right</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyFull', e)} 
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F1F5F9] text-[#334155]" 
          title="Justify"
        >
          <span className="material-symbols-outlined text-base">format_align_justify</span>
        </button>
      </div>
      <div 
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={handleInput}
        className="p-4 min-h-[160px] outline-none prose prose-sm max-w-none text-sm text-[#0F172A] empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 cursor-text"
        data-placeholder={placeholder}
      />
    </div>
  );
};

export default RichTextEditor;
