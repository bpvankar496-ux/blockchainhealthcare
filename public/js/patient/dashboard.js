// patient/dashboard.js
// Patients don't get the stats dashboard (doctor-only), so this file
// covers their main "hub" interaction instead: contacting reception for
// help, and viewing replies to messages they've sent.



async function contactReception() { 
  showModal('Ask Reception', ` 
    <p class="text-slate-500 text-sm mb-4">You can send a message to Reception to ask your question or request help. Reception will reply as soon as possible.</p> 
    <textarea id="inquiryInput" rows="4" placeholder="Write your message... (e.g. 'I want to reschedule my appointment')" 
      class="input-field w-full px-4 py-2.5 border border-slate-200 rounded-xl mb-4 focus:outline-none"></textarea> 
    <button onclick="submitInquiry()" class="btn-primary w-full font-bold py-3 rounded-xl mb-3"> 
      Send to Reception 
    </button> 
    <button onclick="viewMyInquiries()" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl text-sm"> 
      My Previous Messages 
    </button> 
  `); 
  setTimeout(() => document.getElementById('inquiryInput')?.focus(), 100); 
} 
 
async function submitInquiry() { 
  const message = document.getElementById('inquiryInput').value.trim(); 
  if (!message) { showToast('Please enter a message!', 'yellow'); return; } 
  try { 
    await fetch('/api/inquiries', { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ 
        fromEmail: currentUser.email, 
        fromName: currentUser.name, 
        fromRole: currentUser.role, 
        message 
      }) 
    }); 
    document.querySelector('.fixed.inset-0')?.remove(); 
    showToast('Message sent to Reception! ✓', 'green'); 
  } catch (err) { 
    showToast('Error sending message!', 'red'); 
  } 
} 
 
async function viewMyInquiries() { 
  try { 
    const res = await fetch(`/api/inquiries?email=${currentUser.email}`); 
    const data = await res.json(); 
    if (data.success && data.data.length > 0) { 
      const list = data.data.map(i => ` 
        <div class="border-b border-slate-100 py-3"> 
          <p class="text-sm text-slate-800 font-medium">${i.message}</p> 
          <p class="text-xs text-slate-400 mt-1">${new Date(i.createdAt).toLocaleString()}</p> 
          ${i.reply ? `<div class="bg-blue-50 text-blue-700 text-sm rounded-lg p-2 mt-2">💬 Reception: ${i.reply}</div>` 
            : `<span class="text-xs text-amber-500 font-semibold">⏳ Waiting for reply...</span>`} 
        </div> 
      `).join(''); 
      showModal('My Messages', `<div class="space-y-1 max-h-96 overflow-y-auto">${list}</div>`); 
    } else { 
      showModal('My Messages', `<p class="text-slate-500 text-center py-4">No messages yet.</p>`); 
    } 
  } catch (err) { 
    showToast('Failed to load messages!', 'red'); 
  } 
}