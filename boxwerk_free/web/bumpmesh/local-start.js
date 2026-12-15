// SPDX-License-Identifier: AGPL-3.0-only
const gate=document.getElementById('localGate');
gate.addEventListener('cancel',e=>e.preventDefault());
gate.showModal();
document.getElementById('startLocal').onclick=async()=>{
 try {
    // Apply saved theme before first paint to avoid flash
    (function() {
      const t = localStorage.getItem('stlt-theme');
      // If user never picked a theme, respect their OS preference
      const prefersDark = t ? t === 'dark'
                            : window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (!prefersDark) document.documentElement.setAttribute('data-theme', 'light');
    })();
  
 }catch{}
 gate.close();
 await import('./js/main.js');
};
