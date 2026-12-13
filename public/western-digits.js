/* Ala Al Raf: display digits as Western 0-9, without changing saved data or editing input. */
(function(root){
  'use strict';
  const rx=/[\u0660-\u0669\u06F0-\u06F9]/g;
  const isArabicDigit=/[\u0660-\u0669\u06F0-\u06F9]/;
  const convert=value=>String(value).replace(rx,char=>String(char.charCodeAt(0)-(char.charCodeAt(0)<=0x0669?0x0660:0x06F0)));
  const excluded=new Set(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','CODE','PRE']);
  function eligible(node){
    const parent=node.parentElement;
    return Boolean(parent&&!excluded.has(parent.tagName)&&!parent.isContentEditable&&!parent.closest('[data-preserve-native-digits]'));
  }
  function textNode(node){
    if(!eligible(node)||!isArabicDigit.test(node.nodeValue||''))return;
    node.nodeValue=convert(node.nodeValue);
  }
  function attributes(element){
    if(!element||element.nodeType!==1||excluded.has(element.tagName))return;
    for(const name of ['title','placeholder','aria-label']){
      const text=element.getAttribute(name);
      if(text&&isArabicDigit.test(text))element.setAttribute(name,convert(text));
    }
  }
  function normalize(element){
    if(!element)return;
    if(element.nodeType===3){textNode(element);return}
    if(element.nodeType!==1||excluded.has(element.tagName)||element.closest('[data-preserve-native-digits]'))return;
    attributes(element);
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())textNode(walker.currentNode);
    for(const child of element.querySelectorAll('[title],[placeholder],[aria-label]'))attributes(child);
  }
  function start(){
    if(!document.body)return;
    normalize(document.body);
    // Normalize only the changed DOM fragments, not the entire page after every render.
    const observer=new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='characterData')textNode(record.target);
        else if(record.type==='attributes')attributes(record.target);
        else for(const node of record.addedNodes)normalize(node);
      }
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','placeholder','aria-label']});
  }
  root.RAF_DIGITS={convert,normalize};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(window);
