import React, { useRef, useEffect } from 'react';

const RichTextEditor = ({ value, onChange, placeholder, name }) => {
  const editorRef = useRef(null);
  
  // To avoid cursor jumping, we only set innerHTML when not focused, 
  // or on initial mount if it's different.
  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML && document.activeElement !== editorRef.current) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      // Simulate a standard event-like object for generic onChange handlers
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
    <div className="border border-outline-variant rounded-lg overflow-hidden flex flex-col bg-white focus-within:ring-2 focus-within:ring-primary focus-within:border-primary transition-all">
      <div className="flex gap-1 p-2 border-b border-outline-variant bg-surface-container-lowest flex-wrap">
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('bold', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface font-bold text-sm" 
          title="Bold"
        >
          B
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('italic', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface italic font-serif text-sm" 
          title="Italic"
        >
          I
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('underline', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface underline text-sm mr-2" 
          title="Underline"
        >
          U
        </button>
        
        {/* Alignment Options */}
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyLeft', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface" 
          title="Align Left"
        >
          <span className="material-symbols-outlined text-sm">format_align_left</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyCenter', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface" 
          title="Align Center"
        >
          <span className="material-symbols-outlined text-sm">format_align_center</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyRight', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface" 
          title="Align Right"
        >
          <span className="material-symbols-outlined text-sm">format_align_right</span>
        </button>
        <button 
          type="button" 
          onMouseDown={(e) => executeCommand('justifyFull', e)} 
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-surface-container text-on-surface" 
          title="Justify"
        >
          <span className="material-symbols-outlined text-sm">format_align_justify</span>
        </button>
      </div>
      <div 
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={handleInput}
        className="p-4 min-h-[120px] outline-none prose prose-sm max-w-none empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 cursor-text"
        data-placeholder={placeholder}
      />
    </div>
  );
};

export default RichTextEditor;
