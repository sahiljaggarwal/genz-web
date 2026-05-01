/**
 * Applies Bionic Reading logic to a string of text.
 * Bolds the first 40-60% of each word.
 */
export function applyBionicReading(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      const words = text.split(/(\s+)/);
      const bionicWords = words.map(word => {
        if (!word.trim() || word.length < 2) return word;
        
        // Skip common short words or keep it simple
        const mid = Math.ceil(word.length * 0.4);
        const boldPart = word.substring(0, mid);
        const normalPart = word.substring(mid);
        
        return `<b>${boldPart}</b>${normalPart}`;
      });
      
      const span = document.createElement('span');
      span.innerHTML = bionicWords.join('');
      node.parentNode?.replaceChild(span, node);
    } else {
      for (let i = 0; i < node.childNodes.length; i++) {
        walk(node.childNodes[i]);
      }
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

/**
 * Hook for epubjs to apply bionic reading to a section
 */
export function bionicHook(contents: any) {
  const body = contents.document.body;
  
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (!text.trim()) return;
      
      const words = text.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      
      words.forEach(word => {
        if (!word.trim() || word.length < 2) {
          frag.appendChild(document.createTextNode(word));
          return;
        }
        
        const mid = Math.ceil(word.length * 0.5);
        const bold = document.createElement('b');
        bold.textContent = word.substring(0, mid);
        bold.style.fontWeight = '700'; // Extra bold for Genz
        
        frag.appendChild(bold);
        frag.appendChild(document.createTextNode(word.substring(mid)));
      });
      
      node.parentNode?.replaceChild(frag, node);
    } else {
      // Don't process script or style tags
      if (node.nodeName === 'SCRIPT' || node.nodeName === 'STYLE') return;
      
      const children = Array.from(node.childNodes);
      children.forEach(child => walk(child));
    }
  };

  walk(body);
}
