<template>
  <div class="p-4 md:p-6">
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6 max-w-3xl">
      <div class="flex items-center gap-4 mb-6">
        <RouterLink
          :to="'/Paket/Master-Wisata'"
          class="text-gray-600 hover:text-[#007b6f] flex items-center gap-1"
        >
          <i class="fas fa-arrow-left"></i>
          <span>Kembali</span>
        </RouterLink>
        <h1 class="text-xl font-medium text-gray-900">
          {{ isEdit ? 'Edit Master Wisata' : 'Tambah Master Wisata' }}
        </h1>
      </div>

      <form @submit.prevent="saveData" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="nama_paket" class="block text-sm font-medium text-gray-700 mb-1">
              Nama Paket <span class="text-red-500">*</span>
            </label>
            <input
              v-model="formData.nama_paket"
              type="text"
              id="nama_paket"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="Contoh: Wisata Turki 7H6M"
            />
          </div>
          <div>
            <label for="slug" class="block text-sm font-medium text-gray-700 mb-1">
              Slug
            </label>
            <input
              v-model="formData.slug"
              type="text"
              id="slug"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="wisata-turki-7h6m (opsional)"
            />
            <p class="text-xs text-gray-500 mt-1">
              Identifier unik. Kosongkan agar diisi otomatis dari nama paket.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label for="durasi_hari" class="block text-sm font-medium text-gray-700 mb-1">
              Durasi Hari <span class="text-red-500">*</span>
            </label>
            <input
              v-model.number="formData.durasi_hari"
              type="number"
              id="durasi_hari"
              min="1"
              max="60"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            />
          </div>
          <div>
            <label for="durasi_malam" class="block text-sm font-medium text-gray-700 mb-1">
              Durasi Malam
            </label>
            <input
              v-model.number="formData.durasi_malam"
              type="number"
              id="durasi_malam"
              min="0"
              max="60"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            />
          </div>
          <div>
            <label for="harga_paket" class="block text-sm font-medium text-gray-700 mb-1">
              Harga Paket (IDR) <span class="text-red-500">*</span>
            </label>
            <input
              v-model.number="formData.harga_paket"
              type="number"
              id="harga_paket"
              min="0"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="15000000"
            />
          </div>
        </div>

        <div>
          <label for="deskripsi" class="block text-sm font-medium text-gray-700 mb-1">
            Deskripsi
          </label>
          <textarea
            v-model="formData.deskripsi"
            id="deskripsi"
            rows="3"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            placeholder="Deskripsi singkat paket wisata/liburan"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Itinerary (lokasi)
          </label>
          <p class="text-xs text-gray-500 mb-2">
            Minimal isi 1 lokasi. Anda bisa menambah lebih banyak baris.
          </p>
          <div class="space-y-2">
            <div
              v-for="(loc, idx) in formData.itinerary"
              :key="idx"
              class="flex items-center gap-2"
            >
              <input
                v-model="formData.itinerary[idx]"
                type="text"
                class="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
                :placeholder="`Lokasi ${idx + 1}`"
              />
              <button
                type="button"
                class="px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                @click="removeItinerary(idx)"
                :disabled="formData.itinerary.length <= 1"
              >
                Hapus
              </button>
            </div>
          </div>
          <button
            type="button"
            class="mt-2 px-3 py-1.5 border border-[#007b6f] text-[#007b6f] rounded-md text-sm hover:bg-[#007b6f] hover:text-white"
            @click="addItinerary"
          >
            + Tambah lokasi
          </button>
        </div>

        <!-- Foto: upload (saat edit) atau URL -->
        <div class="border-t pt-6">
          <div class="flex items-center justify-between mb-3">
            <label class="font-medium text-gray-700">Foto</label>
            <label
              v-if="formData.id"
              class="cursor-pointer text-sm text-[#007b6f] hover:underline flex items-center gap-1"
            >
              <input ref="fotoInputRef" type="file" accept="image/*" class="hidden" @change="onFileFoto" />
              <i class="fas fa-upload"></i> Upload foto
            </label>
          </div>
          <div v-if="!formData.id" class="text-gray-500 text-sm mb-3">
            Simpan data dulu, lalu buka halaman edit untuk mengunggah foto.
          </div>
          <div v-else class="flex items-start gap-4 mb-4">
            <div class="w-36 h-28 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center shrink-0">
              <img v-if="fotoPreviewUrl" :src="fotoPreviewUrl" alt="Foto paket" class="w-full h-full object-cover" />
              <i v-else class="fas fa-image text-gray-400 text-2xl"></i>
            </div>
            <div class="text-sm text-gray-600">
              <p class="font-medium text-gray-800">Aturan upload</p>
              <ul class="list-disc ml-5 mt-1 space-y-1">
                <li>Format: gambar (jpg/png/webp)</li>
                <li>Maks: 5MB</li>
              </ul>
              <p v-if="uploadingFoto" class="mt-2 text-[#007b6f]">Mengunggah foto...</p>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label for="foto_url" class="block text-sm font-medium text-gray-700 mb-1">
                URL Foto (opsional, atau upload di atas)
              </label>
              <input
                v-model="formData.foto_url"
                type="text"
                id="foto_url"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
                placeholder="https://contoh.com/gambar.jpg"
              />
            </div>
            <div>
            <label for="urutan" class="block text-sm font-medium text-gray-700 mb-1">
              Urutan
            </label>
            <input
              v-model.number="formData.urutan"
              type="number"
              id="urutan"
              min="0"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="0"
            />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <label class="flex items-center gap-2">
            <input v-model="formData.is_active" type="checkbox" class="rounded border-gray-300" />
            <span>Aktif</span>
          </label>
        </div>

        <div class="flex gap-3 pt-4 border-t">
          <button
            type="submit"
            :disabled="saving"
            class="px-4 py-2 bg-[#007b6f] text-white rounded-md hover:bg-[#00665c] disabled:opacity-50"
          >
            {{ saving ? 'Menyimpan...' : 'Simpan' }}
          </button>
          <RouterLink
            :to="'/Paket/Master-Wisata'"
            class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Batal
          </RouterLink>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApi } from '@/api/useApi'

const route = useRoute()
const router = useRouter()
const api = useApi()

const idParam = computed(() => {
  const id = route.params.id
  if (id === undefined || id === '' || id === 'new') return null
  const n = parseInt(String(id), 10)
  return isNaN(n) ? null : n
})

const isEdit = computed(() => idParam.value != null)

const formData = ref({
  id: null as number | null,
  nama_paket: '',
  slug: '',
  durasi_hari: 7 as number,
  durasi_malam: 6 as number,
  harga_paket: 0 as number,
  deskripsi: '',
  itinerary: [''] as string[],
  foto_url: '',
  foto_file_url: '' as string,
  urutan: 0 as number,
  is_active: true,
})

const saving = ref(false)
const uploadingFoto = ref(false)
const fotoInputRef = ref<HTMLInputElement | null>(null)
const fotoPreviewUrl = computed(() => formData.value.foto_file_url || formData.value.foto_url || '')

function addItinerary () {
  formData.value.itinerary.push('')
}

function removeItinerary (idx: number) {
  if (formData.value.itinerary.length <= 1) return
  formData.value.itinerary.splice(idx, 1)
}

async function loadDetail () {
  if (!idParam.value) return
  try {
    const res = await api.get(`/sistem-admin/master-wisata/${idParam.value}`)
    const d = res.data?.data ?? res.data
    if (d) {
      formData.value = {
        id: d.id,
        nama_paket: d.nama_paket ?? '',
        slug: d.slug ?? '',
        durasi_hari: Number(d.durasi_hari) || 1,
        durasi_malam: Number(d.durasi_malam) || 0,
        harga_paket: Number(d.harga_paket) || 0,
        deskripsi: d.deskripsi ?? '',
        itinerary: Array.isArray(d.itinerary) && d.itinerary.length > 0 ? d.itinerary : [''],
        foto_url: d.foto_url ?? '',
        foto_file_url: d.foto_file_url ?? '',
        urutan: Number(d.urutan) || 0,
        is_active: d.is_active !== false,
      }
    }
  } catch (err) {
    console.error('Gagal load detail master wisata', err)
  }
}

async function saveData () {
  if (!formData.value.nama_paket.trim()) {
    alert('Nama paket tidak boleh kosong')
    return
  }
  const harga = Number(formData.value.harga_paket)
  if (isNaN(harga) || harga < 0) {
    alert('Harga harus angka dan tidak negatif')
    return
  }
  const hari = Number(formData.value.durasi_hari)
  if (!hari || hari < 1) {
    alert('Durasi hari minimal 1')
    return
  }
  const cleanedItinerary = formData.value.itinerary
    .map((x) => String(x || '').trim())
    .filter((x) => x !== '')
  if (cleanedItinerary.length === 0) {
    alert('Isi minimal 1 lokasi itinerary')
    return
  }

  saving.value = true
  try {
    const payload = {
      nama_paket: formData.value.nama_paket,
      slug: formData.value.slug || undefined,
      durasi_hari: hari,
      durasi_malam: Number(formData.value.durasi_malam) || 0,
      harga_paket: harga,
      deskripsi: formData.value.deskripsi || undefined,
      itinerary: cleanedItinerary,
      foto_url: formData.value.foto_url || undefined,
      urutan: Number(formData.value.urutan) || 0,
      is_active: formData.value.is_active,
    }
    if (!isEdit.value) {
      await api.post('/sistem-admin/master-wisata', payload)
    } else {
      await api.put(`/sistem-admin/master-wisata/${formData.value.id}`, payload)
    }
    router.push('/Paket/Master-Wisata')
  } catch (err: any) {
    const msg = err.response?.data?.message || err.message || 'Gagal menyimpan'
    alert(msg)
  } finally {
    saving.value = false
  }
}

async function onFileFoto (e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!formData.value.id) {
    alert('Simpan data dulu sebelum upload foto')
    input.value = ''
    return
  }
  if (!file.type.startsWith('image/')) {
    alert('Silakan pilih file gambar (JPG, PNG, WebP).')
    input.value = ''
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    alert('Ukuran file maksimal 5MB.')
    input.value = ''
    return
  }
  uploadingFoto.value = true
  try {
    const fd = new FormData()
    fd.append('wisata_id', String(formData.value.id))
    fd.append('file', file)
    const res = await api.post('/sistem-admin/master-wisata/upload-foto', fd)
    const data = res?.data?.data ?? res?.data
    if (data?.url) formData.value.foto_file_url = data.url
  } catch (err: any) {
    const msg = err.response?.data?.message || err.message || 'Gagal upload foto'
    alert(msg)
  } finally {
    uploadingFoto.value = false
    if (input) input.value = ''
  }
}

onMounted(() => {
  if (idParam.value) loadDetail()
})

watch(idParam, (newId) => {
  if (newId) loadDetail()
  else {
    formData.value = {
      id: null,
      nama_paket: '',
      slug: '',
      durasi_hari: 7,
      durasi_malam: 6,
      harga_paket: 0,
      deskripsi: '',
      itinerary: [''],
      foto_url: '',
      foto_file_url: '',
      urutan: 0,
      is_active: true,
    }
  }
})
</script>

