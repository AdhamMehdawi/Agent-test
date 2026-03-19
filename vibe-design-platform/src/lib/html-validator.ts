// ============================================================
// Module 1.3: HTML Validation & Repair
// Cleans and fixes LLM-generated HTML output
// ============================================================

export function validateAndRepairHTML(html: string): string {
  let cleaned = html;

  // Strip markdown code fences if present
  cleaned = cleaned.replace(/^```html?\s*\n?/i, '');
  cleaned = cleaned.replace(/\n?```\s*$/i, '');
  cleaned = cleaned.trim();

  // Ensure doctype
  if (!cleaned.toLowerCase().startsWith('<!doctype')) {
    cleaned = '<!DOCTYPE html>\n' + cleaned;
  }

  // Ensure html tag
  if (!/<html/i.test(cleaned)) {
    cleaned = cleaned.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<html lang="en">');
    cleaned += '\n</html>';
  }

  // Ensure lang attribute on html tag
  if (/<html(?!\s[^>]*lang)/i.test(cleaned)) {
    cleaned = cleaned.replace(/<html/i, '<html lang="en"');
  }

  // Ensure head with meta charset and viewport
  if (!/<head/i.test(cleaned)) {
    cleaned = cleaned.replace(
      /<html[^>]*>/i,
      '$&\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>Generated UI</title>\n</head>'
    );
  } else {
    if (!/<meta[^>]*charset/i.test(cleaned)) {
      cleaned = cleaned.replace(/<head>/i, '<head>\n<meta charset="UTF-8">');
    }
    if (!/<meta[^>]*viewport/i.test(cleaned)) {
      cleaned = cleaned.replace(
        /<head>/i,
        '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1.0">'
      );
    }
  }

  // Ensure body tag
  if (!/<body/i.test(cleaned)) {
    const headEnd = cleaned.indexOf('</head>');
    if (headEnd !== -1) {
      const afterHead = headEnd + '</head>'.length;
      const beforeClose = cleaned.lastIndexOf('</html>');
      if (beforeClose !== -1) {
        const bodyContent = cleaned.slice(afterHead, beforeClose);
        cleaned =
          cleaned.slice(0, afterHead) +
          '\n<body>' +
          bodyContent +
          '</body>\n' +
          cleaned.slice(beforeClose);
      }
    }
  }

  // Fix self-closing tags that shouldn't be
  const voidElements = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'];
  const selfClosingRegex = /<(\w+)([^>]*?)\/>/g;
  cleaned = cleaned.replace(selfClosingRegex, (match, tag, attrs) => {
    if (voidElements.includes(tag.toLowerCase())) {
      return match; // void elements can self-close
    }
    return `<${tag}${attrs}></${tag}>`;
  });

  // Add alt attributes to images missing them
  cleaned = cleaned.replace(/<img(?![^>]*alt=)/gi, '<img alt="Image"');

  // Add role="button" to divs/spans with onClick-like attributes
  cleaned = cleaned.replace(
    /<(div|span)([^>]*)(onclick|data-link)([^>]*)>/gi,
    '<$1 role="button" tabindex="0"$2$3$4>'
  );

  // Remove duplicate attributes that might have been added
  cleaned = cleaned.replace(/\s(role|tabindex)="[^"]*"\s+\1="[^"]*"/g, (match) => {
    const parts = match.trim().split(/\s+/);
    return ' ' + parts[0];
  });

  return cleaned;
}

export function extractHTMLContent(rawLLMOutput: string): string {
  // Try to find HTML document in LLM output
  const htmlMatch = rawLLMOutput.match(/<!DOCTYPE html>[\s\S]*<\/html>/i);
  if (htmlMatch) return htmlMatch[0];

  // Try to find just HTML tags
  const tagMatch = rawLLMOutput.match(/<html[\s\S]*<\/html>/i);
  if (tagMatch) return '<!DOCTYPE html>\n' + tagMatch[0];

  // If no HTML structure found, wrap in basic document
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Generated UI</title>
</head>
<body>
${rawLLMOutput}
</body>
</html>`;
}

export function sanitizeForIframe(html: string): string {
  // Remove scripts for safe iframe rendering
  let safe = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  // Remove on* event handlers
  safe = safe.replace(/\s+on\w+="[^"]*"/gi, '');
  safe = safe.replace(/\s+on\w+='[^']*'/gi, '');
  return safe;
}
