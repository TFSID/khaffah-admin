<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\MasterWisata;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class MasterWisataController extends Controller
{
    /** Prefix URL untuk file di storage (baca dari config agar jalan saat config:cache). */
    private static function storageUrlPrefix(): string
    {
        $prefix = config('filesystems.storage_url_prefix', 'storage');
        return $prefix !== null && $prefix !== '' ? rtrim(str_replace('\\', '/', $prefix), '/') : 'storage';
    }

    private static function buildFotoUrl(?string $path): ?string
    {
        if (! $path) return null;
        $normalized = trim(str_replace('\\', '/', $path));
        if ($normalized === '') return null;
        $baseUrl = rtrim(config('app.url'), '/');
        $prefix = self::storageUrlPrefix();
        $clean = ltrim($normalized, '/');

        if (str_starts_with($clean, $prefix . '/')) {
            return $baseUrl . '/' . $clean;
        }
        return $baseUrl . '/' . $prefix . '/' . $clean;
    }

    /**
     * List wisata (paginated, filter by is_active & search).
     */
    public function index(Request $request)
    {
        $query = MasterWisata::query();

        if ($request->has('is_active') && $request->is_active !== '') {
            $query->where('is_active', (bool) $request->is_active);
        }
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where(function ($qry) use ($q) {
                $qry->where('nama_paket', 'like', $q)
                    ->orWhere('slug', 'like', $q)
                    ->orWhere('deskripsi', 'like', $q);
            });
        }

        $perPage = min((int) $request->get('per_page', 15), 100);
        $items = $query->orderBy('urutan')->orderBy('nama_paket')->paginate($perPage);

        $data = collect($items->items())->map(function ($row) {
            return [
                'id' => $row->id,
                'nama_paket' => $row->nama_paket,
                'slug' => $row->slug,
                'durasi_hari' => (int) $row->durasi_hari,
                'durasi_malam' => (int) $row->durasi_malam,
                'harga_paket' => (int) $row->harga_paket,
                'deskripsi' => $row->deskripsi,
                'itinerary' => is_array($row->itinerary) ? $row->itinerary : [],
                'foto' => $row->foto,
                'foto_url' => $row->foto_url,
                'foto_file_url' => self::buildFotoUrl($row->foto),
                'urutan' => (int) $row->urutan,
                'is_active' => (bool) $row->is_active,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ];
        });

        return response()->json([
            'status' => true,
            'message' => 'Daftar master wisata berhasil diambil',
            'data' => $data,
            'meta' => [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
            ],
        ]);
    }

    /**
     * List sederhana untuk dropdown (tanpa pagination).
     */
    public function list(Request $request)
    {
        $query = MasterWisata::query()->orderBy('urutan')->orderBy('nama_paket');

        if ($request->has('is_active') && $request->is_active !== '') {
            $query->where('is_active', (bool) $request->is_active);
        }
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where(function ($qry) use ($q) {
                $qry->where('nama_paket', 'like', $q)->orWhere('slug', 'like', $q);
            });
        }

        $limit = min((int) $request->get('limit', 50), 200);
        $items = $query->limit($limit)->get();

        return response()->json([
            'status' => true,
            'message' => 'Daftar master wisata berhasil diambil',
            'data' => $items->map(fn ($v) => [
                'id' => $v->id,
                'nama_paket' => $v->nama_paket,
                'slug' => $v->slug,
                'durasi_hari' => (int) $v->durasi_hari,
                'durasi_malam' => (int) $v->durasi_malam,
                'harga_paket' => (int) $v->harga_paket,
                'deskripsi' => $v->deskripsi,
                'itinerary' => is_array($v->itinerary) ? $v->itinerary : [],
                'foto_url' => $v->foto_url,
                'foto_file_url' => self::buildFotoUrl($v->foto),
                'urutan' => (int) $v->urutan,
                'is_active' => (bool) $v->is_active,
            ]),
        ]);
    }

    /**
     * Public API: list master wisata untuk halaman /mitra/komponen/wisata (no auth).
     */
    public function listPublic(Request $request)
    {
        $query = MasterWisata::where('is_active', true)->orderBy('urutan')->orderBy('nama_paket');
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where('nama_paket', 'like', $q);
        }
        $items = $query->get();

        return response()->json([
            'status' => true,
            'message' => 'OK',
            'data' => $items->map(fn ($v) => [
                'id' => $v->id,
                'nama_paket' => $v->nama_paket,
                'slug' => $v->slug,
                'durasi_hari' => (int) $v->durasi_hari,
                'durasi_malam' => (int) $v->durasi_malam,
                'harga_paket' => (int) $v->harga_paket,
                'deskripsi' => $v->deskripsi,
                'itinerary' => is_array($v->itinerary) ? $v->itinerary : [],
                'foto_url' => $v->foto_url,
                'foto_file_url' => self::buildFotoUrl($v->foto),
                'urutan' => (int) $v->urutan,
            ]),
        ], 200);
    }

    public function show($id)
    {
        $item = MasterWisata::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master wisata tidak ditemukan'], 404);
        }
        $data = $item->toArray();
        $data['foto_file_url'] = self::buildFotoUrl($item->foto);

        return response()->json([
            'status' => true,
            'message' => 'Detail master wisata berhasil diambil',
            'data' => $data,
        ]);
    }

    /**
     * Upload foto wisata (multipart: file, wisata_id).
     */
    public function uploadFoto(Request $request)
    {
        $request->validate([
            'wisata_id' => 'required|exists:master_wisata_m,id',
            'file' => 'required|file|image|max:5120',
        ]);

        $item = MasterWisata::find($request->wisata_id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master wisata tidak ditemukan'], 404);
        }

        Storage::disk('public')->makeDirectory('foto_wisata');
        $path = $request->file('file')->store('foto_wisata', 'public');

        if ($item->foto && Storage::disk('public')->exists($item->foto)) {
            Storage::disk('public')->delete($item->foto);
        }

        $item->foto = $path;
        $item->save();

        return response()->json([
            'status' => true,
            'message' => 'Foto berhasil diupload',
            'data' => [
                'path' => $path,
                'url' => self::buildFotoUrl($path),
            ],
        ], 201);
    }

    public function store(Request $request)
    {
        $rules = [
            'nama_paket' => 'required|string|max:150',
            'slug' => 'nullable|string|max:120|unique:master_wisata_m,slug',
            'durasi_hari' => 'required|integer|min:1|max:60',
            'durasi_malam' => 'nullable|integer|min:0|max:60',
            'harga_paket' => 'required|numeric|min:0',
            'deskripsi' => 'nullable|string',
            'itinerary' => 'nullable|array',
            'itinerary.*' => 'nullable|string|max:200',
            'foto' => 'nullable|string|max:500',
            'foto_url' => 'nullable|string|max:800',
            'urutan' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ];
        $validator = Validator::make($request->all(), $rules);
        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $slug = $request->filled('slug') ? $request->slug : Str::slug($request->nama_paket);
        if (MasterWisata::where('slug', $slug)->exists()) {
            $slug = $slug . '-' . time();
        }

        $itinerary = $request->input('itinerary');
        if (! is_array($itinerary)) $itinerary = [];
        $itinerary = array_values(array_filter(array_map(fn ($x) => is_string($x) ? trim($x) : '', $itinerary), fn ($x) => $x !== ''));

        $item = MasterWisata::create([
            'nama_paket' => $request->nama_paket,
            'slug' => $slug,
            'durasi_hari' => (int) $request->durasi_hari,
            'durasi_malam' => (int) ($request->durasi_malam ?? 0),
            'harga_paket' => (int) round((float) $request->harga_paket),
            'deskripsi' => $request->deskripsi,
            'itinerary' => $itinerary,
            'foto' => $request->foto,
            'foto_url' => $request->foto_url,
            'urutan' => (int) ($request->urutan ?? 0),
            'is_active' => $request->boolean('is_active', true),
        ]);

        $data = $item->toArray();
        $data['foto_file_url'] = self::buildFotoUrl($item->foto);

        return response()->json([
            'status' => true,
            'message' => 'Master wisata berhasil ditambahkan',
            'data' => $data,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $item = MasterWisata::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master wisata tidak ditemukan'], 404);
        }

        $rules = [
            'nama_paket' => 'sometimes|string|max:150',
            'slug' => 'sometimes|string|max:120|unique:master_wisata_m,slug,' . $id,
            'durasi_hari' => 'sometimes|integer|min:1|max:60',
            'durasi_malam' => 'nullable|integer|min:0|max:60',
            'harga_paket' => 'sometimes|numeric|min:0',
            'deskripsi' => 'nullable|string',
            'itinerary' => 'nullable|array',
            'itinerary.*' => 'nullable|string|max:200',
            'foto' => 'nullable|string|max:500',
            'foto_url' => 'nullable|string|max:800',
            'urutan' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
        ];
        $validator = Validator::make($request->all(), $rules);
        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'message' => 'Validasi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        if ($request->has('nama_paket')) $item->nama_paket = $request->nama_paket;
        if ($request->has('slug')) $item->slug = $request->slug;
        if ($request->has('durasi_hari')) $item->durasi_hari = (int) $request->durasi_hari;
        if (array_key_exists('durasi_malam', $request->all())) $item->durasi_malam = (int) ($request->durasi_malam ?? 0);
        if ($request->has('harga_paket')) $item->harga_paket = (int) round((float) $request->harga_paket);
        if (array_key_exists('deskripsi', $request->all())) $item->deskripsi = $request->deskripsi;

        if (array_key_exists('itinerary', $request->all())) {
            $it = $request->input('itinerary');
            if (! is_array($it)) $it = [];
            $it = array_values(array_filter(array_map(fn ($x) => is_string($x) ? trim($x) : '', $it), fn ($x) => $x !== ''));
            $item->itinerary = $it;
        }

        if (array_key_exists('foto', $request->all())) $item->foto = $request->foto;
        if (array_key_exists('foto_url', $request->all())) $item->foto_url = $request->foto_url;
        if (array_key_exists('urutan', $request->all())) $item->urutan = (int) $request->urutan;
        if ($request->has('is_active')) $item->is_active = $request->boolean('is_active');

        $item->save();

        $data = $item->toArray();
        $data['foto_file_url'] = self::buildFotoUrl($item->foto);

        return response()->json([
            'status' => true,
            'message' => 'Master wisata berhasil diupdate',
            'data' => $data,
        ]);
    }

    public function destroy($id)
    {
        $item = MasterWisata::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master wisata tidak ditemukan'], 404);
        }

        if ($item->foto && Storage::disk('public')->exists($item->foto)) {
            Storage::disk('public')->delete($item->foto);
        }
        $item->delete();

        return response()->json([
            'status' => true,
            'message' => 'Master wisata berhasil dihapus',
        ]);
    }
}

