const styles={b:'bold',i:'italic',big:'large-text',small:'small-text',h1:'h1',h2:'h2',h3:'h3'};

function appendText(parent,text) {
  // The heading itself already starts a new line in the rendered text.
  if(parent.children.at(-1)?.type?.startsWith('h')) text=text.replace(/^[\t ]*\r?\n/,'');
  if(text) parent.children.push(text);
}

// Only paired formatting markers create nodes. Other markup stays literal.
export function textView({text}) {
  const root={type:'text',props:{},children:[]};
  const stack=[root];
  let offset=0;
  for(const match of text.matchAll(/<(\/?)(b|i|big|small|h[1-3])>/g)) {
    const parent=stack.at(-1);
    if(offset<match.index) appendText(parent,text.slice(offset,match.index));
    const type=styles[match[2]];
    if(match[1]) {
      if(parent.type!==type) return {...root,children:[text]};
      stack.pop();
    } else {
      if(stack.length>16 || type.startsWith('h') && parent!==root) return {...root,children:[text]};
      const child={type,props:{},children:[]};
      parent.children.push(child);
      stack.push(child);
    }
    offset=match.index+match[0].length;
  }
  if(stack.length!==1) return {...root,children:[text]};
  if(offset<text.length) appendText(root,text.slice(offset));
  return root;
}

export function fitTextContent(scroller) {
  const {clientHeight,firstElementChild:text}=scroller;
  if(!clientHeight) return;
  text.removeAttribute('data-compact');
  text.toggleAttribute('data-compact',text.offsetHeight>clientHeight);
}
