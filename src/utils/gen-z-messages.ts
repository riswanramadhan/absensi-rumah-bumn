// Gen Z Style Message Generator
// Friendly, supportive, engaging messages for all app contexts
// NO emojis - all feedback done via icons in UI layer

export type MessageContext =
  | 'check_in'
  | 'check_out'
  | 'leave_approved_izin'
  | 'leave_approved_sakit'
  | 'leave_hold'
  | 'leave_rejected'
  | 'leave_resubmitted'
  | 'absent_marked'
  | 'welcome'
  | 'profile_updated'
  | 'attendance_complete'
  | 'leave_submitted';

const MESSAGES: Record<MessageContext, string[]> = {
  check_in: [
    'Oke gas! Semangat kerja hari ini, kamu pasti bisa!',
    'Check-in berhasil! Hari ini kita produktif lagi, yuk!',
    'Sip, sudah tercatat! Tunjukkan skill terbaikmu hari ini!',
    'Mantap, sudah hadir! Let\'s get things done!',
    'Noted! Kamu sudah selangkah lebih maju dari yang masih rebahan.',
    'Hadir on time? That\'s the energy we need! Semangat!',
    'Check-in done! Saatnya buktikan kalau kamu beda.',
    'Halo superstar! Absensi masuk tercatat, gas kerja!',
    'Masuk nih! Good vibes only hari ini ya!',
    'Yess check-in sukses! Hari ini pasti great day!',
  ],
  check_out: [
    'Good job hari ini! Istirahat yang cukup ya, besok kita gaspol lagi!',
    'Kerja keras hari ini legit banget! Sekarang waktunya recharge.',
    'Pulang dengan tenang karena hari ini sudah produktif! Well done!',
    'Check-out done! Kamu deserve istirahat yang berkualitas.',
    'Absensi lengkap! Apresiasi buat effort kamu hari ini.',
    'Sip, sudah pulang! Jangan lupa quality time buat diri sendiri.',
    'Hari ini keren banget! Enjoy your evening, see you tomorrow!',
    'Work done, time to chill! Besok kita lanjut dominate!',
    'Selesai! Hari ini worth it banget. Take care ya!',
    'Check-out sukses! Kamu layak dapat standing ovation hari ini.',
  ],
  leave_approved_izin: [
    'Izin kamu disetujui! Semoga urusannya lancar semua ya.',
    'Approved! Selesaikan urusanmu dengan baik, kita tunggu kamu balik.',
    'Sip, izin di-acc! Semoga semua berjalan sesuai rencana.',
    'Izin granted! Take your time, tapi jangan lupa balik ya!',
    'Disetujui! Hopefully everything goes well. See you soon!',
    'Oke izin approved! Urus dulu yang penting, kita keep going.',
    'Done, izin kamu di-approve! Semoga lancar jaya.',
    'All good! Izinmu sudah resmi disetujui. Good luck!',
    'Mantap, izin approved! Semoga apa yang kamu urus berjalan smooth.',
    'Izin disetujui! Kita support kamu, selesaikan dengan baik ya.',
  ],
  leave_approved_sakit: [
    'Get well soon! Istirahat yang banyak biar cepet recover ya.',
    'Sakit kamu disetujui. Jaga kesehatan, kita doakan cepat sembuh!',
    'Rest well! Kesehatan nomor satu, kerjaan bisa ditangani.',
    'Approved! Focus on getting better. We got your back!',
    'Semoga cepat pulih! Take all the rest you need.',
    'Izin sakit di-acc. Minum obat, tidur cukup, kita tunggu kamu sehat!',
    'Get well soon ya! Jangan dipaksain, health is wealth!',
    'Sakit approved. Kita doain cepet balik fit! Take care!',
    'Rest up! Kamu bakal lebih kuat setelah recovery ini.',
    'Disetujui! Prioritaskan kesehatanmu, yang lain bisa menyusul.',
  ],
  leave_hold: [
    'Pengajuanmu di-hold dulu ya. Cek catatan reviewer dan edit kalau perlu.',
    'Hold sebentar! Ada yang perlu diperbaiki, cek notes dari admin ya.',
    'Belum bisa diproses nih. Baca feedback admin dan submit ulang ya.',
    'Pengajuan kamu perlu revisi. Cek catatan dan update datanya.',
    'Di-hold dulu, tapi jangan khawatir! Tinggal edit sesuai notes.',
    'Sedikit perbaikan diperlukan. Baca catatan admin dan coba lagi ya.',
    'Hold! Bukan ditolak kok, cuma perlu sedikit adjustment.',
    'Ada notes dari reviewer nih. Baca, edit, submit ulang. Easy!',
  ],
  leave_rejected: [
    'Maaf, pengajuanmu belum bisa disetujui kali ini. Cek alasannya ya.',
    'Ditolak, tapi jangan down! Baca feedbacknya dan coba lagi nanti.',
    'Belum approved kali ini. Semoga next time bisa di-acc ya!',
    'Sayangnya ditolak. Cek catatan reviewer untuk info lebih lanjut.',
    'Not approved kali ini. Stay positive, ada kesempatan lain!',
    'Pengajuan tidak disetujui. Baca alasannya supaya next bisa lebih baik.',
  ],
  leave_resubmitted: [
    'Mantap, sudah diedit dan dikirim ulang! Semoga kali ini approved!',
    'Resubmit berhasil! Fingers crossed, semoga di-acc ya.',
    'Oke sudah terkirim lagi! Kita harap kali ini lancar.',
    'Edit done, submitted! Let\'s hope for the best!',
    'Pengajuan updated dan terkirim! Semoga reviewernya approve.',
    'Nice, sudah disubmit ulang! We\'re rooting for you!',
  ],
  absent_marked: [
    'Kamu tercatat tidak hadir hari ini. Kalau ada kendala, hubungi admin ya.',
    'Absensi tidak terdeteksi hari ini. Jangan sampai kelewat lagi besok!',
    'Hari ini kamu tercatat tanpa keterangan. Pastikan absen besok ya.',
    'Tidak ada record absensi hari ini. Kalau ini error, lapor ke admin.',
    'Kamu belum absen hari ini dan tercatat tanpa keterangan.',
  ],
  welcome: [
    'Welcome back! Siap produktif hari ini?',
    'Hai! Good to see you. Let\'s make today count!',
    'Halo! Semangat menjalani hari ini ya.',
    'Hey there! Ready to rock today?',
    'Selamat datang kembali! Ayo kita mulai hari ini.',
  ],
  profile_updated: [
    'Profil berhasil diperbarui! Looking good!',
    'Update done! Data kamu sekarang up-to-date.',
    'Sip, profil sudah di-update! Keren!',
    'Profil saved! Terima kasih sudah update datanya.',
    'Done! Perubahan profil berhasil disimpan.',
  ],
  attendance_complete: [
    'Absensi hari ini sudah lengkap! Top banget!',
    'Check-in dan check-out done! Hari ini kamu keren!',
    'All done untuk hari ini! Absensi lengkap, mantap!',
    'Perfect attendance hari ini! Keep it up!',
    'Lengkap! Kamu memang bisa diandalkan.',
  ],
  leave_submitted: [
    'Pengajuan berhasil dikirim! Tinggal tunggu verifikasi admin.',
    'Submitted! Pengajuanmu sedang dalam antrian review.',
    'Sip, sudah terkirim! Kita tunggu kabar dari admin ya.',
    'Done! Pengajuanmu akan segera diproses.',
    'Terkirim! Nanti kamu dapat notifikasi kalau sudah di-review.',
  ],
};

// Track last message per context to avoid immediate repetition
const lastMessageIndex: Partial<Record<MessageContext, number>> = {};

/**
 * Generate a random Gen Z style message for the given context
 * Avoids repeating the same message back-to-back
 */
export function generateGenZMessage(context: MessageContext): string {
  const messages = MESSAGES[context];
  if (!messages || messages.length === 0) {
    return 'Berhasil!';
  }

  let index: number;
  const lastIndex = lastMessageIndex[context];

  if (messages.length === 1) {
    index = 0;
  } else {
    // Pick random index different from last
    do {
      index = Math.floor(Math.random() * messages.length);
    } while (index === lastIndex);
  }

  lastMessageIndex[context] = index;
  return messages[index];
}

/**
 * Get a deterministic message based on date (consistent per day)
 * Useful for dashboard where message shouldn't change on re-render
 */
export function getDailyMessage(context: MessageContext): string {
  const messages = MESSAGES[context];
  if (!messages || messages.length === 0) return 'Berhasil!';

  const today = new Date();
  const dayIndex = (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % messages.length;
  return messages[dayIndex];
}
