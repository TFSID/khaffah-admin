<template>
  <div class="p-4 md:p-6">
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <div class="flex items-center gap-4 mb-6">
        <RouterLink
          :to="'/Paket/Master-Mutawwif'"
          class="text-gray-600 hover:text-[#007b6f] flex items-center gap-1"
        >
          <i class="fas fa-arrow-left"></i>
          <span>Kembali</span>
        </RouterLink>
        <h1 class="text-xl font-medium text-gray-900">
          {{ isEdit ? 'Edit Master Mutawwif' : 'Tambah Master Mutawwif' }}
        </h1>
      </div>

      <form @submit.prevent="saveData" class="space-y-6 max-w-3xl">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="nama_lengkap" class="block text-sm font-medium text-gray-700 mb-1">
              Nama Lengkap <span class="text-red-500">*</span>
            </label>
            <input
              v-model="formData.nama_lengkap"
              type="text"
              id="nama_lengkap"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="Nama lengkap mutawwif"
            />
          </div>

          <div>
            <label for="jenis_kelamin" class="block text-sm font-medium text-gray-700 mb-1">
              Jenis Kelamin <span class="text-red-500">*</span>
            </label>
            <select
              v-model="formData.jenis_kelamin"
              id="jenis_kelamin"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            >
              <option value="laki">Laki-laki</option>
              <option value="perempuan">Perempuan</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="status_pernikahan" class="block text-sm font-medium text-gray-700 mb-1">
              Status Pernikahan <span class="text-red-500">*</span>
            </label>
            <select
              v-model="formData.status_pernikahan"
              id="status_pernikahan"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            >
              <option value="lajang">Lajang</option>
              <option value="menikah">Menikah</option>
              <option value="janda">Janda</option>
              <option value="duda">Duda</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label for="grade" class="block text-sm font-medium text-gray-700 mb-1">
              Grade <span class="text-red-500">*</span>
            </label>
            <select
              v-model="formData.grade"
              id="grade"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            >
              <option value="junior">Junior</option>
              <option value="profesional">Profesional</option>
            </select>
          </div>

          <div>
            <label for="harga_per_hari" class="block text-sm font-medium text-gray-700 mb-1">
              Harga Layanan (per hari) <span class="text-red-500">*</span>
            </label>
            <input
              v-model.number="formData.harga_per_hari"
              type="number"
              id="harga_per_hari"
              min="0"
              step="1000"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="350000"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label for="urutan" class="block text-sm font-medium text-gray-700 mb-1">Urutan</label>
            <input
              v-model.number="formData.urutan"
              type="number"
              id="urutan"
              min="0"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
              placeholder="0"
            />
          </div>
          <div class="flex items-center">
            <label class="flex items-center gap-2 mt-6">
              <input v-model="formData.is_active" type="checkbox" class="rounded border-gray-300" />
              <span>Aktif</span>
            </label>
          </div>
        </div>

        <div>
          <label for="keterangan" class="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
          <textarea
            v-model="formData.keterangan"
            id="keterangan"
            rows="3"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#007b6f]"
            placeholder="Keterangan (opsional)"
          />
        </div>

        <!-- Foto (hanya saat edit) -->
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

          <div v-if="!formData.id" class="text-gray-500 text-sm">
            Simpan data mutawwif terlebih dahulu, lalu buka halaman ini lagi untuk mengunggah foto.
          </div>

          <div v-else class="flex items-start gap-4">
            <div class="w-28 h-28 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center">
              <img v-if="fotoPreviewUrl" :src="fotoPreviewUrl" alt="foto" class="w-full h-full object-cover" />
              <i v-else class="fas fa-user text-gray-400 text-2xl"></i>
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
            :to="'/Paket/Master-Mutawwif'"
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
  nama_lengkap: '',
  jenis_kelamin: 'laki' as 'laki' | 'perempuan',
  status_pernikahan: 'lajang' as 'lajang' | 'menikah' | 'janda' | 'duda' | 'lainnya',
  grade: 'junior' as 'junior' | 'profesional',
  foto: '' as string,
  foto_url: '' as string,
  harga_per_hari: 0 as number,
  keterangan: '' as string,
  urutan: 0 as number,
  is_active: true,
})

const saving = ref(false)
const uploadingFoto = ref(false)
const fotoInputRef = ref<HTMLInputElement | null>(null)
const fotoPreviewUrl = computed(() => formData.value.foto_url || '')

async function loadDetail () {
  if (!idParam.value) return
  try {
    const res = await api.get(`/sistem-admin/master-mutawwif/${idParam.value}`)
    const d = res.data?.data ?? res.data
    if (d) {
      formData.value = {
        id: d.id,
        nama_lengkap: d.nama_lengkap ?? '',
        jenis_kelamin: (d.jenis_kelamin === 'perempuan' ? 'perempuan' : 'laki'),
        status_pernikahan: (['lajang', 'menikah', 'janda', 'duda', 'lainnya'].includes(d.status_pernikahan) ? d.status_pernikahan : 'lajang'),
        grade: (['junior', 'profesional'].includes(d.grade) ? d.grade : 'junior'),
        foto: d.foto ?? '',
        foto_url: d.foto_url ?? '',
        harga_per_hari: Number(d.harga_per_hari) || 0,
        keterangan: d.keterangan ?? '',
        urutan: Number(d.urutan) || 0,
        is_active: d.is_active !== false,
      }
    }
  } catch (err) {
    console.error('Gagal load detail master mutawwif', err)
  }
}

async function saveData () {
  if (!formData.value.nama_lengkap.trim()) {
    alert('Nama lengkap tidak boleh kosong')
    return
  }
  const harga = Number(formData.value.harga_per_hari)
  if (isNaN(harga) || harga < 0) {
    alert('Harga per hari harus angka dan tidak negatif')
    return
  }
  saving.value = true
  try {
    const payload = {
      nama_lengkap: formData.value.nama_lengkap,
      jenis_kelamin: formData.value.jenis_kelamin,
      status_pernikahan: formData.value.status_pernikahan,
      grade: formData.value.grade,
      foto: formData.value.foto || undefined,
      harga_per_hari: harga,
      keterangan: formData.value.keterangan || undefined,
      urutan: Number(formData.value.urutan) || 0,
      is_active: formData.value.is_active,
    }
    if (!isEdit.value) {
      await api.post('/sistem-admin/master-mutawwif', payload)
    } else {
      await api.put(`/sistem-admin/master-mutawwif/${formData.value.id}`, payload)
    }
    router.push('/Paket/Master-Mutawwif')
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
  uploadingFoto.value = true
  try {
    const fd = new FormData()
    fd.append('mutawwif_id', String(formData.value.id))
    fd.append('file', file)
    const res = await api.post('/sistem-admin/master-mutawwif/upload-foto', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    } as any)
    const data = res?.data?.data ?? res?.data
    if (data?.path) formData.value.foto = data.path
    if (data?.url) formData.value.foto_url = data.url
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
      nama_lengkap: '',
      jenis_kelamin: 'laki',
      status_pernikahan: 'lajang',
      grade: 'junior',
      foto: '',
      foto_url: '',
      harga_per_hari: 0,
      keterangan: '',
      urutan: 0,
      is_active: true,
    }
  }
})
</script>

