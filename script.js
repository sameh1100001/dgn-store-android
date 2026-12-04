// دالة إرسال الرقم لجوجل شيت
function sendPhoneToSheet(phone) {
    // ⚠️ حط هنا الرابط بتاعك من Google Apps Script
    const scriptURL = 'ضع_الرابط_هنا'; 

    if (scriptURL === 'ضع_الرابط_هنا') {
        console.log('الرابط مش موجود، تم تجاهل الإرسال');
        return; 
    }

    let formData = new FormData();
    formData.append('phone', phone);

    // إرسال البيانات في الخلفية بدون ما تعطل المتجر
    fetch(scriptURL, { 
        method: 'POST', 
        body: formData,
        mode: 'no-cors' 
    })
    .then(() => console.log('تم إرسال الرقم بنجاح ✅'))
    .catch(error => console.log('خطأ في الإرسال ❌', error));
}
