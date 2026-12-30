/* =========================
   PENGATURAN ADMIN
   ========================= */

const nomorAdminQRIS = "6281994936866";
const nomorAdminOffline = "6281953139284";


/* =========================
   PENGATURAN GOOGLE SHEET
   ========================= */

const URL_SPREADSHEET = "https://script.google.com/macros/s/AKfycbxtEwmTBEZmPdoUARF28FUNksDjNAAmRf8u0bJDxR5bSgIBLtR-Z0huF5tIXDLqtGzc/exec";

const BATAS_PESERTA = 320;


/* =========================
   PENGATURAN HARGA TIKET
   ========================= */

const hargaTiket = {

    1: 47000,

    2: 92000,

    3: 135000,

    4: 176000,

    5: 215000

};


/* =========================
   MENGHITUNG TOTAL BIAYA
   ========================= */

function hitungTotalBiaya() {

    return hargaTiket[jumlahTiket] || 0;

}


/* =========================
   FORMAT RUPIAH
   ========================= */

function formatRupiah(angka) {

    return "Rp" + angka.toLocaleString("id-ID");

}


/* =========================
   DATA PENDAFTARAN
   ========================= */

let jumlahTiket = 0;
let daftarID = [];
let sedangMengirim = false;


/* =========================
   PILIH TIKET
   ========================= */

function pilihTiket(jumlah) {

    jumlahTiket = jumlah;

    document.getElementById("halamanTiket").style.display = "none";
    document.getElementById("halamanData").style.display = "block";

    let form = document.getElementById("formPeserta");

    form.innerHTML = "";

    for (let i = 1; i <= jumlah; i++) {

        form.innerHTML += `

            <div class="peserta">

                <h3>Peserta ${i}</h3>

                <label>Nama Lengkap:</label>

                <input
                    type="text"
                    name="nama${i}"
                    placeholder="Nama peserta ${i}"
                    required
                >

                <label>Email:</label>

                <input
                    type="email"
                    name="email${i}"
                    placeholder="Email peserta ${i}"
                    required
                >

                <label>No. HP:</label>

                <input
                    type="tel"
                    name="hp${i}"
                    placeholder="Nomor HP peserta ${i}"
                    required
                >

                <label>Asal Sekolah:</label>

                <input
                    type="text"
                    name="sekolah${i}"
                    placeholder="Masukkan nama sekolah"
                    required
                >

                <label>Foto Kartu Pelajar / KIA:</label>

                <input
                    type="file"
                    name="kartu${i}"
                    accept="image/*"
                    required
                >

            </div>

        `;
    }

}


/* =========================
   ID PENDAFTARAN
   ========================= */

function buatIDPendaftaran() {

    let nomor = parseInt(
        localStorage.getItem("nomorPendaftaran") || "0",
        10
    );

    nomor++;

    localStorage.setItem("nomorPendaftaran", nomor);

    return "202716" + String(nomor).padStart(3, "0");

}


/* =========================
   VALIDASI DATA PESERTA
   ========================= */

function kePembayaran() {

    let form = document.getElementById("formPeserta");

    if (!form.reportValidity()) {
        return;
    }

    daftarID = [];

    for (let i = 1; i <= jumlahTiket; i++) {

        daftarID.push(buatIDPendaftaran());

    }

    document.getElementById("halamanData").style.display = "none";

    document.getElementById("halamanPembayaran").style.display = "block";

}


/* =========================
   KOMPRES FOTO
   ========================= */

function kompresFoto(file) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = function(e) {

            const gambar = new Image();

            gambar.onload = function() {

                const canvas = document.createElement("canvas");

                const batas = 1200;

                let lebar = gambar.width;
                let tinggi = gambar.height;

                if (lebar > batas || tinggi > batas) {

                    const skala = Math.min(
                        batas / lebar,
                        batas / tinggi
                    );

                    lebar *= skala;
                    tinggi *= skala;

                }

                canvas.width = Math.round(lebar);
                canvas.height = Math.round(tinggi);

                const context = canvas.getContext("2d");

                context.drawImage(
                    gambar,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", 0.75)
                );

            };

            gambar.onerror = function() {
                reject("Foto tidak dapat dibaca.");
            };

            gambar.src = e.target.result;

        };

        reader.onerror = function() {
            reject("Gagal membaca file.");
        };

        reader.readAsDataURL(file);

    });

}


/* =========================
   MENGAMBIL DATA PESERTA
   ========================= */

async function ambilDataPeserta() {

    let peserta = [];

    for (let i = 1; i <= jumlahTiket; i++) {

        const fileKartu = document.querySelector(
            `[name="kartu${i}"]`
        ).files[0];

        const fotoKartu = await kompresFoto(fileKartu);

        peserta.push({

            id: daftarID[i - 1],

            nama: document.querySelector(
                `[name="nama${i}"]`
            ).value,

            email: document.querySelector(
                `[name="email${i}"]`
            ).value,

            hp: document.querySelector(
                `[name="hp${i}"]`
            ).value,

            sekolah: document.querySelector(
                `[name="sekolah${i}"]`
            ).value,

            fotoKartu: {
                data: fotoKartu
            }

        });

    }

    return peserta;

}


/* =========================
   MEMERIKSA STATUS PENDAFTARAN
   ========================= */

function tungguStatusPendaftaran(requestId) {

    return new Promise((resolve, reject) => {

        const mulai = Date.now();

        function periksa() {

            const callback =
                "statusTouch16_" + Date.now() +
                "_" + Math.floor(Math.random() * 10000);

            const script = document.createElement("script");

            const url = URL_SPREADSHEET +
                "?requestId=" + encodeURIComponent(requestId) +
                "&callback=" + callback +
                "&t=" + Date.now();

            let selesai = false;

            window[callback] = function(hasil) {

                if (selesai) return;

                selesai = true;

                delete window[callback];

                script.remove();

                if (hasil.status === "pending") {

                    if (Date.now() - mulai > 30000) {
                        reject("Waktu pemeriksaan habis.");
                    } else {
                        setTimeout(periksa, 800);
                    }

                    return;

                }

                resolve(hasil);

            };

            script.onerror = function() {

                if (selesai) return;

                selesai = true;

                delete window[callback];

                script.remove();

                if (Date.now() - mulai > 30000) {
                    reject("Gagal memeriksa status pendaftaran.");
                } else {
                    setTimeout(periksa, 1000);
                }

            };

            script.src = url;

            document.body.appendChild(script);

        }

        periksa();

    });

}


/* =========================
   KIRIM DATA KE SPREADSHEET
   DENGAN BATAS 320 PESERTA
   ========================= */

async function simpanKeSpreadsheet(metode) {

    try {

        const peserta = await ambilDataPeserta();

        let buktiPembayaran = null;

        if (metode === "QRIS") {

            const fileBukti = document.getElementById(
                "buktiPembayaran"
            ).files[0];

            if (!fileBukti) {

                alert("Upload bukti pembayaran terlebih dahulu.");

                return false;

            }

            const fotoBukti = await kompresFoto(fileBukti);

            buktiPembayaran = {
                data: fotoBukti
            };

        }

        const requestId =
            "TOUCH16_" + Date.now() + "_" +
            Math.random().toString(36).substring(2, 10);

        const dataPendaftaran = {

            requestId: requestId,

            jumlahTiket: jumlahTiket,

            metode: metode,

            peserta: peserta,

            buktiPembayaran: buktiPembayaran

        };

        // Mengirim data ke server.

        await fetch(URL_SPREADSHEET, {

            method: "POST",

            mode: "no-cors",

            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },

            body: JSON.stringify(dataPendaftaran)

        });

        // Memeriksa hasil dari server.

        const hasil = await tungguStatusPendaftaran(requestId);

        // Jika kuota sudah penuh.

        if (hasil.status === "full") {

            alert(
                "MOHON MAAF!\n\n" +
                "Kuota pendaftaran TOUCH#16 telah penuh.\n\n" +
                "Jumlah peserta terdaftar: " +
                hasil.jumlahTerdaftar + " orang.\n\n" +
                "Batas maksimal: " + BATAS_PESERTA +
                " orang.\n\n" +
                "Pendaftaran tidak dapat dilanjutkan."
            );

            return false;

        }

        // Jika pengiriman gagal.

        if (hasil.status !== "success") {

            alert(
                "Pendaftaran gagal disimpan.\n\n" +
                (hasil.message || "Silakan coba kembali.")
            );

            return false;

        }

        return true;

    } catch (error) {

        console.error(error);

        alert(
            "Gagal mengirim atau memeriksa data.\n" +
            "Silakan periksa koneksi internet dan coba kembali."
        );

        return false;

    }

}


/* =========================
   AMBIL NAMA PESERTA
   ========================= */

function ambilNamaPeserta() {

    let nama = [];

    for (let i = 1; i <= jumlahTiket; i++) {

        nama.push(
            document.querySelector(`[name="nama${i}"]`).value
        );

    }

    return nama;

}


/* =========================
   RESET KE HALAMAN AWAL
   ========================= */

function resetKeHalamanTiket() {

    document.getElementById("halamanData").style.display = "none";

    document.getElementById("halamanPembayaran").style.display = "none";

    document.getElementById("halamanQRIS").style.display = "none";

    document.getElementById("halamanTiket").style.display = "block";

    // Kosongkan form peserta.

    document.getElementById("formPeserta").innerHTML = "";

    // Kosongkan bukti pembayaran.

    document.getElementById("buktiPembayaran").value = "";

    // Reset pilihan metode pembayaran.

    document.querySelectorAll('input[name="metode"]').forEach(input => {

        input.checked = false;

    });

    // Reset total biaya QRIS.

    document.getElementById("totalBiayaQRIS").innerText = "Rp0";

    // Reset data.

    jumlahTiket = 0;

    daftarID = [];

    sedangMengirim = false;

    // Reset tombol pembayaran.

    const tombolSelanjutnya = document.getElementById("tombolSelanjutnya");

    tombolSelanjutnya.disabled = false;

    tombolSelanjutnya.innerText = "Selanjutnya";

    // Reset tombol WhatsApp.

    const tombolChat = document.getElementById("tombolChatAdmin");

    tombolChat.disabled = false;

    tombolChat.innerText = "Chat Admin WhatsApp";

}


/* =========================
   KIRIM WHATSAPP ADMIN
   ========================= */

function kirimWhatsApp(metode) {

    let namaPeserta = ambilNamaPeserta();

    let nomorAdmin = metode === "QRIS"
        ? nomorAdminQRIS
        : nomorAdminOffline;

    // Menghitung total biaya tiket.

    let totalBiaya = hitungTotalBiaya();

    let daftarPeserta = "";

    for (let i = 0; i < jumlahTiket; i++) {

        daftarPeserta +=
            `${i + 1}. - *Nama*: ${namaPeserta[i]}\n` +
            `     - *ID*: ${daftarID[i]}\n`;

    }

    let pesan =
`*KONFIRMASI PENDAFTARAN TOUCH#16*

Halo Admin TOUCH#16, saya ingin mengonfirmasi pendaftaran tiket.

*DATA PESERTA*
${daftarPeserta}
*Jumlah Tiket*: ${jumlahTiket} Orang

*TOTAL PEMBAYARAN*: ${formatRupiah(totalBiaya)}

*Metode Pembayaran*: ${metode}

Mohon konfirmasi pendaftaran saya. Terima kasih.`;

    let linkWhatsApp =
        "https://wa.me/" +
        nomorAdmin +
        "?text=" +
        encodeURIComponent(pesan);

    // Tandai pendaftaran sudah dikirim.

    sessionStorage.setItem("pendaftaranSelesai", "true");

    // Siapkan halaman awal.

    resetKeHalamanTiket();

    // Buka WhatsApp.

    window.location.assign(linkWhatsApp);

}


/* =========================
   PILIH METODE PEMBAYARAN
   ========================= */

async function lanjutPembayaran() {

    if (sedangMengirim) return;

    let metode = document.querySelector(
        'input[name="metode"]:checked'
    );

    if (!metode) {

        alert("Silakan pilih metode pembayaran terlebih dahulu.");

        return;

    }

    // PEMBAYARAN QRIS

    if (metode.value === "QRIS") {

        // Hitung total biaya tiket.

        const total = hitungTotalBiaya();

        // Tampilkan total biaya di halaman QRIS.

        document.getElementById("totalBiayaQRIS").innerText =
            formatRupiah(total);

        document.getElementById("halamanPembayaran").style.display = "none";

        document.getElementById("halamanQRIS").style.display = "block";

        return;

    }

    // PEMBAYARAN OFFLINE

    else if (metode.value === "Offline") {

        sedangMengirim = true;

        const tombol = document.getElementById(
            "tombolSelanjutnya"
        );

        tombol.disabled = true;

        tombol.innerText = "Mengirim Data...";

        try {

            const berhasil = await simpanKeSpreadsheet("Offline");

            if (berhasil) {

                tombol.innerText = "Berhasil! Mengalihkan...";

                kirimWhatsApp("Offline");

            } else {

                sedangMengirim = false;

                tombol.disabled = false;

                tombol.innerText = "Selanjutnya";

            }

        } catch (error) {

            console.error(error);

            sedangMengirim = false;

            tombol.disabled = false;

            tombol.innerText = "Selanjutnya";

            alert("Terjadi kesalahan. Silakan coba kembali.");

        }

    }

}


/* =========================
   CHAT ADMIN QRIS
   ========================= */

async function chatAdminQRIS() {

    if (sedangMengirim) return;

    let bukti = document.getElementById("buktiPembayaran");

    if (!bukti.files || bukti.files.length === 0) {

        alert("Silakan upload bukti pembayaran terlebih dahulu.");

        return;

    }

    if (!bukti.files[0].type.startsWith("image/")) {

        alert("Bukti pembayaran harus berupa gambar.");

        return;

    }

    sedangMengirim = true;

    const tombol = document.getElementById("tombolChatAdmin");

    tombol.disabled = true;

    tombol.innerText = "Mengirim Data...";

    try {

        const berhasil = await simpanKeSpreadsheet("QRIS");

        if (berhasil) {

            tombol.innerText = "Berhasil! Mengalihkan...";

            kirimWhatsApp("QRIS");

        } else {

            sedangMengirim = false;

            tombol.disabled = false;

            tombol.innerText = "Chat Admin WhatsApp";

        }

    } catch (error) {

        console.error(error);

        sedangMengirim = false;

        tombol.disabled = false;

        tombol.innerText = "Chat Admin WhatsApp";

        alert("Terjadi kesalahan. Silakan coba kembali.");

    }

}


/* =========================
   FUNGSI KEMBALI
   ========================= */

function kembali() {

    document.getElementById("halamanData").style.display = "none";

    document.getElementById("halamanTiket").style.display = "block";

}


function kembaliKeData() {

    document.getElementById("halamanPembayaran").style.display = "none";

    document.getElementById("halamanData").style.display = "block";

}


function kembaliKePembayaran() {

    document.getElementById("halamanQRIS").style.display = "none";

    document.getElementById("halamanPembayaran").style.display = "block";

}


/* =========================
   DETEKSI KEMBALI DARI WHATSAPP
   ========================= */

window.addEventListener("pageshow", function() {

    if (sessionStorage.getItem("pendaftaranSelesai") === "true") {

        resetKeHalamanTiket();

        sessionStorage.removeItem("pendaftaranSelesai");

    }

});