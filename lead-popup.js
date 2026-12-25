import { setupEnquiryContact } from "./enquiry-contact.js";
/* Shared, visitor-initiated enquiry and newsletter popup. */
const WEBHOOK_URL     = 'https://hook.eu1.make.com/2r0f6hgm3eoywvzxzgaf2dgb2oq6uwbx';
const FIRESTORE_SDK   = 'https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js';
function injectStyles() {
  if (document.getElementById('mr-lp-style')) return;
  const css = `
  .mr-lp-overlay{position:fixed;inset:0;z-index:1000000;display:flex;align-items:center;justify-content:center;padding:16px;
    background:rgba(0,6,20,0.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
    opacity:0;transition:opacity .3s ease;cursor:auto;}
  .mr-lp-overlay.mr-show{opacity:1;}
  .mr-lp-box{position:relative;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;
    background:#021233;border:1px solid #00f5ff;border-radius:8px;padding:34px 30px 28px;
    box-shadow:0 0 50px rgba(0,245,255,0.25);color:#e8f4ff;font-family:'Rajdhani',sans-serif;
    transform:translateY(24px) scale(.97);transition:transform .35s cubic-bezier(.34,1.56,.64,1);}
  .mr-show .mr-lp-box{transform:translateY(0) scale(1);}
  .mr-lp-box::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;
    background:linear-gradient(90deg,transparent,#00f5ff,#ff0080,transparent);}
  .mr-lp-close{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:6px;cursor:pointer;
    background:rgba(255,255,255,0.04);border:1px solid rgba(0,245,255,0.3);color:#00f5ff;font-size:16px;line-height:1;transition:all .2s;}
  .mr-lp-close:hover{background:rgba(255,0,128,0.15);border-color:#ff0080;color:#ff0080;}
  .mr-lp-tag{font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#00f5ff;margin-bottom:10px;}
  .mr-lp-title{font-family:'Orbitron',monospace;font-size:20px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;line-height:1.25;margin:0 30px 8px 0;}
  .mr-lp-title span{color:#00f5ff;text-shadow:0 0 20px rgba(0,245,255,0.5);}
  .mr-lp-sub{font-size:15px;line-height:1.55;color:rgba(232,244,255,0.6);margin:0 0 20px;}
  .mr-lp-form{display:flex;flex-direction:column;gap:13px;}
  .mr-lp-field{display:flex;flex-direction:column;gap:5px;}
  .mr-lp-field label{font-family:'Share Tech Mono',monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:rgba(232,244,255,0.55);}
  .mr-lp-field label i{color:#ff0080;font-style:normal;}
  .mr-lp-field input,.mr-lp-field select,.mr-lp-field textarea{width:100%;padding:12px 13px;background:rgba(0,0,0,0.5);border:1px solid rgba(255,255,255,0.2);
    color:#fff;border-radius:4px;font-family:'Share Tech Mono',monospace;font-size:14px;outline:none;transition:border-color .2s,box-shadow .2s;}
  .mr-lp-field input::placeholder{color:rgba(232,244,255,0.3);}
  .mr-lp-field input:focus,.mr-lp-field select:focus{border-color:#00f5ff;box-shadow:0 0 12px rgba(0,245,255,0.3);}
  .mr-lp-field select{appearance:auto;} .mr-lp-field select option{color:#000;}
  .mr-lp-hp{position:absolute!important;left:-9999px!important;opacity:0;height:0;width:0;}
  .mr-lp-submit{padding:15px;background:#25D366;color:#07132e;border:none;border-radius:4px;cursor:pointer;margin-top:4px;
    font-family:'Orbitron',monospace;font-weight:700;font-size:13px;letter-spacing:2px;transition:all .25s;box-shadow:0 4px 15px rgba(37,211,102,0.4);}
  .mr-lp-submit:hover{transform:translateY(-2px);box-shadow:0 10px 30px rgba(37,211,102,0.55);filter:brightness(1.1);}
  .mr-lp-submit:disabled{opacity:.6;cursor:wait;transform:none;}
  .mr-lp-later{background:none;border:none;color:rgba(232,244,255,0.45);font-family:'Share Tech Mono',monospace;font-size:12px;
    letter-spacing:2px;text-transform:uppercase;cursor:pointer;padding:8px;text-align:center;transition:color .2s;}
  .mr-lp-later:hover{color:#00f5ff;}
  .mr-lp-status{display:none;text-align:center;font-family:'Share Tech Mono',monospace;font-size:13px;line-height:1.5;}
  .mr-lp-thanks{text-align:center;padding:30px 6px 14px;}
  .mr-lp-thanks .mr-ico{font-size:52px;display:block;margin-bottom:14px;}
  .mr-lp-thanks h3{font-family:'Orbitron',monospace;font-size:18px;letter-spacing:2px;color:#00ff88;text-shadow:0 0 20px rgba(0,255,136,0.4);margin:0 0 10px;text-transform:uppercase;}
  .mr-lp-thanks p{font-size:16px;color:rgba(232,244,255,0.7);line-height:1.6;margin:0;}
  .mr-lp-box,.mr-lp-box *{box-sizing:border-box;}
  .mr-lp-box{max-height:92dvh;} .mr-lp-field textarea{min-height:76px;resize:vertical;}
  /* Internship popup is intentionally compact and fully visible without an inner scrollbar. */
  .mr-lp-box-internship{overflow:hidden;max-height:92dvh;padding:26px 28px 20px;}
  .mr-lp-box-internship .mr-lp-sub{margin-bottom:14px;}
  .mr-lp-box-internship .mr-lp-form{gap:10px;}
  .mr-lp-box-internship .mr-lp-field{gap:4px;}
  .mr-lp-box-internship .mr-lp-field input,.mr-lp-box-internship .mr-lp-field select,.mr-lp-box-internship .mr-lp-field textarea{padding:10px 12px;}
  .mr-lp-box-internship .mr-lp-field textarea{min-height:64px;}
  .mr-lp-box-internship .mr-lp-submit{padding:12px;margin-top:0;}
  .mr-lp-box-internship .mr-lp-later{padding:4px;}
  @media(max-height:760px){.mr-lp-box-internship{padding:18px 22px 14px;}.mr-lp-box-internship .mr-lp-form{gap:7px;}.mr-lp-box-internship .mr-lp-sub{margin-bottom:9px;}.mr-lp-box-internship .mr-lp-field input,.mr-lp-box-internship .mr-lp-field select,.mr-lp-box-internship .mr-lp-field textarea{padding:8px 10px;}.mr-lp-box-internship .mr-lp-field textarea{min-height:52px;}}
  @media(max-width:480px){.mr-lp-box-internship{padding:22px 16px 16px;}.mr-lp-box-internship .mr-lp-title{font-size:17px;}}
  .mr-lp-form [hidden]{display:none!important;}
  .mr-lp-consent{display:flex;align-items:flex-start;gap:10px;color:#d5e5f5;font-size:14px;line-height:1.5;}
  .mr-lp-consent input{width:auto;flex:none;margin-top:4px;}
  .mr-lp-consent a,.mr-lp-sub a{color:#00f5ff;text-decoration:underline;}
  .mr-lp-field label{color:#c0d5e5;} .mr-lp-field input::placeholder{color:#94a3b8;}
  .mr-lp-field select option{color:#fff;background:#07132e;}
  .mr-lp-box :focus-visible{outline:2px solid #00f5ff;outline-offset:3px;}
  .mr-lp-status{margin:0;} .mr-lp-box input,.mr-lp-box textarea{cursor:text;}
  .mr-lp-box select,.mr-lp-box button,.mr-lp-box a,.mr-lp-box input[type=checkbox]{cursor:pointer;}
  @media(max-width:480px){.mr-lp-box{padding:28px 18px 22px;}.mr-lp-title{font-size:17px;}}
  `;
  const el = document.createElement('style');
  el.id = 'mr-lp-style';
  el.textContent = css;
  document.head.appendChild(el);
}

const HEARD_FROM = ['Google Search','Instagram','Facebook','YouTube','WhatsApp','Friend / Referral','Other'];
const PURPOSES = ['I need digital marketing services','I want to join the digital marketing course','I want an internship','Just browsing','Other'];
const SERVICES = ['Meta Ads','Google Ads','SEO','Web & App Development','Digital Marketing Course','Internship','Other'];
const DURATIONS = ['Not sure yet','1 Month','2 Months','3 Months','4 Months','5 Months','6 Months'];
const COURSE_STATUS = ['Completed Marketer Raja course','Want to join the course first','Learned elsewhere / self-taught','Complete beginner'];
const options = (values, placeholder) => '<option value="">'+placeholder+'</option>'+values.map(v=>'<option value="'+v+'">'+v+'</option>').join('');
let activeOverlay = null;
function loadContactStyles() {
  if (document.getElementById('mr-contact-styles') || [...document.querySelectorAll('link[rel=stylesheet]')].some(el=>el.href.endsWith('/enquiry-contact.css'))) return;
  const link=document.createElement('link'); link.id='mr-contact-styles'; link.rel='stylesheet'; link.href='/enquiry-contact.css'; document.head.appendChild(link);
}
function defaultService() {
  const p=location.pathname.toLowerCase();
  if (/digital-marketing-course/.test(p)) return 'Digital Marketing Course';
  if (/internship/.test(p)) return 'Internship';
  if (/google[-_]ads/.test(p)) return 'Google Ads';
  if (/meta[-_]ads/.test(p)) return 'Meta Ads';
  if (/\/seo(?:[/.]|$)/.test(p)) return 'SEO';
  if (/\/web(?:[/.\-]|$)/.test(p)) return 'Web & App Development';
  return '';
}
function showPopup(mode='default', trigger=document.activeElement) {
  if(activeOverlay) return;
  injectStyles(); loadContactStyles();
  const newsletter=mode==='newsletter';
  // The Internship page uses a shorter enquiry popup; other pages keep the shared fields.
  const internshipPage=/\/internship(?:[/.]|$)/i.test(location.pathname);
  const overlay=document.createElement('div'); overlay.className='mr-lp-overlay'; activeOverlay=overlay;
  const field=(id,label,body)=>'<div class="mr-lp-field"><label for="mr-lp-'+id+'">'+label+'</label>'+body+'</div>';
  const select=(id,values,placeholder,required=false)=>'<select id="mr-lp-'+id+'" '+(required?'required':'')+'>'+options(values,placeholder)+'</select>';
  overlay.innerHTML='<div class="mr-lp-box'+(internshipPage&&!newsletter?' mr-lp-box-internship':'')+'" role="dialog" aria-modal="true" aria-labelledby="mr-lp-title" tabindex="-1">'+
    '<button type="button" class="mr-lp-close" aria-label="Close">✕</button>'+
    '<div id="mr-lp-main"><div class="mr-lp-tag">// Marketer Raja</div><h2 class="mr-lp-title" id="mr-lp-title">'+(newsletter?'Subscribe to <span>Updates</span>':'Tell Us <span>About You</span>')+'</h2>'+
    '<p class="mr-lp-sub">'+(newsletter?'Receive optional article updates by email.':'Share your requirements if you would like our team to contact you.')+'</p>'+
    '<form class="mr-lp-form">'+
    (newsletter?'':field('name','Your Name <i>*</i>','<input id="mr-lp-name" type="text" autocomplete="name" maxlength="120" placeholder="Your name" required>')+
    field('contact','Phone / WhatsApp <i>*</i>','<input id="mr-lp-contact" type="tel" autocomplete="tel" maxlength="32" required>'))+
    field('email','Email Address <i>*</i>','<input id="mr-lp-email" type="email" autocomplete="email" maxlength="254" placeholder="you@example.com" required>')+
    (newsletter?'':field('heard','How did you find our website? (optional)',select('heard',HEARD_FROM,'Select an option'))+
    (internshipPage?'':field('purpose','Purpose of your visit <i>*</i>',select('purpose',PURPOSES,'Select purpose',true))+
    field('service','Service you need <i>*</i>',select('service',SERVICES,'Select a service',true))+
    '<div id="mr-lp-course-extra" hidden>'+field('mode','Class mode <i>*</i>',select('mode',['Online','Physical'],'Select class mode'))+'</div>'+
    '<div id="mr-lp-intern-extra" hidden>'+field('duration','Internship duration <i>*</i>',select('duration',DURATIONS,'Select duration'))+field('course-status','Course status <i>*</i>',select('course-status',COURSE_STATUS,'Select status'))+'</div>'+
    field('budget','Approximate budget (optional)','<input id="mr-lp-budget" type="text" maxlength="100" placeholder="e.g., ₹15,000/month">'))+
    field('message','Requirements (optional)','<textarea id="mr-lp-message" maxlength="2000" placeholder="Tell us about your requirements. Do not include passwords or sensitive information."></textarea>'))+
    (internshipPage&&!newsletter?'':'<label class="mr-lp-consent"><input id="mr-lp-consent" type="checkbox" required><span>'+(newsletter?'I request email article updates and understand I can ask to unsubscribe. Read the':'I request a response to this enquiry using my preferred contact method. My details will be processed as described in the')+' <a href="/privacy.html" target="_blank" rel="noopener">privacy notice</a>.</span></label>')+
    '<input class="mr-lp-hp" id="mr-lp-website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">'+
    '<button type="submit" class="mr-lp-submit">'+(newsletter?'SUBSCRIBE':'SUBMIT ENQUIRY')+' →</button><p class="mr-lp-status" role="status" aria-live="polite"></p><button type="button" class="mr-lp-later">Cancel</button></form></div></div>';
  document.body.appendChild(overlay);
  const prevOverflow=document.body.style.overflow; document.body.style.overflow='hidden';
  const box=overlay.querySelector('.mr-lp-box'), form=overlay.querySelector('form'), status=overlay.querySelector('.mr-lp-status'), btn=overlay.querySelector('.mr-lp-submit');
  const $=id=>overlay.querySelector('#mr-lp-'+id);
  let contactFields=null, sending=false, closed=false;
  const say=(msg,color='#ff7da8')=>{status.textContent=msg;status.style.color=color;status.style.display='block';};
  // Inert background prevents keyboard and assistive-technology interaction with the page.
  const background=[...document.body.children].filter(el=>el!==overlay&&!el.inert&&el.tagName!=='SCRIPT');
  background.forEach(el=>el.inert=true);
  function close() {
    if(closed||sending)return; closed=true;
    document.removeEventListener('keydown',onKey);
    contactFields?.destroy?.();
    overlay.remove(); activeOverlay=null; document.body.style.overflow=prevOverflow;
    background.forEach(el=>el.inert=false);
    if(trigger instanceof HTMLElement && trigger.isConnected)trigger.focus({preventScroll:true});
  }
  function onKey(e) {
    if(e.key==='Escape'){if(overlay.querySelector('.iti__dropdown-content:not(.iti__hide)'))return;e.preventDefault();close();return;}
    if(e.key!=='Tab')return;
    const focusable=[...box.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length>0&&el.getAttribute('aria-hidden')!=='true');
    if(!focusable.length){e.preventDefault();box.focus();return;}
    const first=focusable[0], last=focusable[focusable.length-1];
    if(e.shiftKey&&(document.activeElement===first||!box.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!box.contains(document.activeElement))){e.preventDefault();first.focus();}
  }
  document.addEventListener('keydown',onKey);
  overlay.querySelector('.mr-lp-close').addEventListener('click',close);
  overlay.querySelector('.mr-lp-later').addEventListener('click',close);
  overlay.addEventListener('mousedown',e=>{if(e.target===overlay)close();});
  if(!newsletter){
    try {contactFields=setupEnquiryContact(form,'mr-lp');}
    catch(err){console.error('Phone setup unavailable:',err);say('Phone field could not load. Please reload or contact us directly.');btn.disabled=true;}
    if(!internshipPage){
      const pre=mode==='course'?'Digital Marketing Course':mode==='internship'?'Internship':defaultService();
      if(pre)$('service').value=pre;
      function updateFields(){
        const course=$('service').value==='Digital Marketing Course', intern=$('service').value==='Internship';
        $('course-extra').hidden=!course; $('intern-extra').hidden=!intern;
        $('mode').required=course; $('duration').required=intern; $('course-status').required=intern;
        $('mode').disabled=!course; $('duration').disabled=!intern; $('course-status').disabled=!intern;
      }
      function setPurpose(){const service=$('service').value;$('purpose').value=service==='Digital Marketing Course'?PURPOSES[1]:service==='Internship'?PURPOSES[2]:service?PURPOSES[0]:'';}
      setPurpose();updateFields();$('service').addEventListener('change',()=>{setPurpose();updateFields();});
    }
  }
  requestAnimationFrame(()=>{overlay.classList.add('mr-show');(newsletter?$('email'):$('name')).focus({preventScroll:true});});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(sending||$('website').value||!form.reportValidity())return;
    sending=true;btn.disabled=true;btn.textContent='SENDING…';status.style.display='none';
    try{
      const email=$('email').value.trim();
      let details=null, data=null, source='Popup', formName='popup', submittedService='';
      if(!newsletter){
        details=await contactFields.read();if(!details)return;
        const name=$('name').value.trim();if(!name){say('Enter your name.');return;}
        const service=internshipPage?'Internship':$('service').value, course=service==='Digital Marketing Course', intern=service==='Internship';
        submittedService=service;
        const page=location.pathname;
        source=/\/contact(?:[/.]|$)/.test(page)?'Contact Page':/digital-marketing-course/.test(page)?'Course Page':/internship/.test(page)?'Internship Page':'Popup';
        formName=source==='Contact Page'?'contact':source==='Course Page'?'course':source==='Internship Page'?'internship':'popup';
        data={...details,name,email,service:internshipPage?'Internship':course?service+' ('+$('mode').value+')':intern?service+' ('+$('duration').value+')':service,budget:internshipPage?'-':$('budget').value.trim()||(intern?'Internship':'-'),message:$('message').value.trim(),heardFrom:$('heard').value,purpose:internshipPage?'Internship enquiry':$('purpose').value,source,page,consent:true,privacyVersion:'2026-12-06'};
        if(course)data.mode=$('mode').value;
        if(intern&&!internshipPage){data.internship=$('duration').value;data.courseStatus=$('course-status').value;data.mode=data.courseStatus;}
      }
      const {db}=await import('./firebase-config.js');
      const {collection,addDoc,serverTimestamp}=await import(FIRESTORE_SDK);
      if(newsletter){await addDoc(collection(db,'subscribers'),{email,consent:true,privacyVersion:'2026-12-06',subscribedAt:serverTimestamp()});}
      else{
        await addDoc(collection(db,'enquiries'),{...data,timestamp:serverTimestamp()});
        // Microsoft Ads: classify successful enquiries once, with advertising consent.
        try {
          if (localStorage.getItem('mr_uet_consent_v1') === 'granted') {
            const action = submittedService === 'Internship' ? 'internship_submit' :
              submittedService === 'Digital Marketing Course' ? 'course_enquiry' : 'form_submit';
            window.uetq = window.uetq || [];
            window.uetq.push('event', action, {});
          }
        } catch (err) { console.warn('Microsoft UET event unavailable', err); }
        const phone=details.contact.replace(/[^\d]/g,'');
        const whatsappAllowed=['WhatsApp','Any Method'].includes(details.preferredContact);
        fetch(WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,whatsapp:whatsappAllowed?phone:'',whatsapp_link:whatsappAllowed?'https://wa.me/'+phone:''})}).catch(err=>console.error('Notification routing failed:',err));
        try{if(typeof window.fbq==='function')window.fbq('track','Lead');window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:'generate_lead',form_name:formName,form_location:location.pathname});}catch(err){console.warn('Analytics event unavailable',err);}
      }
      contactFields?.destroy?.();contactFields=null;
      $('main').innerHTML='<div class="mr-lp-thanks"><h3 id="mr-lp-title">Thank you!</h3><p>'+(newsletter?'Your subscription request has been received.':'Your enquiry has been received. Our team will respond as availability permits.')+'</p><button type="button" class="mr-lp-later" id="mr-lp-finish">Close</button></div>';
      $('finish').addEventListener('click',close);$('finish').focus();
    }catch(err){console.error('Submission failed:',err);say('Could not submit. Please try again or contact us directly.');}
    finally{sending=false;if(btn.isConnected){btn.disabled=false;btn.textContent=newsletter?'SUBSCRIBE →':'SUBMIT ENQUIRY →';}}
  });
}
document.addEventListener('click',e=>{
  const trigger=e.target.closest?.('[data-mr-enquiry]');
  if(!trigger)return;e.preventDefault();showPopup(trigger.dataset.mrEnquiry||'default',trigger);
});
export {showPopup};
