(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HeyYouthSanitizer = factory();
  }
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var ALLOWED_TAGS = [
    'a', 'b', 'strong', 'i', 'em', 'u', 'p', 'br', 'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'span', 'div',
    'code', 'pre', 'sub', 'sup', 'hr', 'img'
  ];
  var ALLOWED_ATTR = [
    'href', 'title', 'target', 'rel', 'class', 'style', 'src', 'alt',
    'width', 'height', 'loading', 'data-aos', 'data-aos-delay'
  ];

  function sanitizeUrl(value) {
    if (!value) return '';
    var trimmed = String(value).trim();
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
    if (/^https?:\/\//i.test(trimmed) || /^\/\//.test(trimmed) || /^\//.test(trimmed) || /^\.\.?\//.test(trimmed) || /^#/.test(trimmed) || /^[a-z][a-z0-9+.-]*:/i.test(trimmed) === false) {
      return trimmed;
    }
    return '';
  }

  function sanitizeRichText(html) {
    if (html === null || html === undefined) return '';
    var source = String(html);
    if (!source.trim()) return '';

    if (typeof root !== 'undefined' && root.DOMPurify && typeof root.DOMPurify.sanitize === 'function') {
      return root.DOMPurify.sanitize(source, {
        ALLOWED_TAGS: ALLOWED_TAGS,
        ALLOWED_ATTR: ALLOWED_ATTR,
        ADD_ATTR: ['target'],
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'video', 'audio', 'svg', 'math'],
        FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'contenteditable']
      });
    }

    if (typeof document === 'undefined') {
      return source
        .replace(/<\s*(script|style|iframe|object|embed|form|input|button|textarea|select|video|audio|svg|math)[^>]*>[^]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<\s*(script|style|iframe|object|embed|form|input|button|textarea|select|video|audio|svg|math)[^>]*\/?>/gi, '')
        .replace(/\s+(?:on[a-z0-9_-]+|style|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi, '')
        .replace(/(?:href|src)\s*=\s*["'][^"']*(?:javascript|data|vbscript):[^"']*["']/gi, '')
        .replace(/<!--[^]*?-->/g, '');
    }

    var template = document.createElement('template');
    template.innerHTML = source;
    var prohibited = 'script,style,iframe,object,embed,form,input,button,textarea,select,option,video,audio,svg,math,link,meta,base';
    template.content.querySelectorAll(prohibited).forEach(function (element) { element.remove(); });

    template.content.querySelectorAll('*').forEach(function (element) {
      var tag = element.tagName.toLower
        ? element.tagName.toLowerCase()
        : element.tagName;
      if (ALLOWED_TAGS.indexOf(tag) === -1) {
        element.replaceWith(document.createTextNode(element.textContent || ''));
        return;
      }
      Array.prototype.slice.call(element.attributes).forEach(function (attribute) {
        var name = attribute.name.toLowerCase();
        var value = attribute.value;
        if (ALLOWED_ATTR.indexOf(name) === -1 || name.indexOf('on') === 0) {
          element.removeAttribute(attribute.name);
        } else if (name === 'href' || name === 'src') {
          var safeUrl = sanitizeUrl(value);
          if (!safeUrl) element.removeAttribute(attribute.name);
          else element.setAttribute(attribute.name, safeUrl);
        }
      });
    });

    var holder = document.createElement('div');
    holder.appendChild(template.content.cloneNode(true));
    return holder.innerHTML;
  }

  function sanitizeText(value) {
    if (value === null || value === undefined) return '';
    var source = String(value);
    if (typeof document !== 'undefined') {
      var template = document.createElement('template');
      template.innerHTML = sanitizeRichText(source);
      return (template.content.textContent || '').replace(/\u00a0/g, ' ').trim();
    }
    return source.replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|apos|#39|#x27);/gi, '').trim();
  }

  return {
    sanitizeHtml: sanitizeRichText,
    sanitizeRichText: sanitizeRichText,
    sanitizeText: sanitizeText,
    sanitizeUrl: sanitizeUrl
  };
}));
