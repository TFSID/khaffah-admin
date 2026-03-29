<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\MasterMutawwif;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class MasterMutawwifController extends Controller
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

        // kalau sudah "storage/xxx" simpan apa adanya, kalau belum tambahkan prefix storage.
        if (str_starts_with($clean, $prefix . '/')) {
            return $baseUrl . '/' . $clean;
        }
        return $baseUrl . '/' . $prefix . '/' . $clean;
    }

    /**
     * List mutawwif (paginated, filter by is_active, jenis_kelamin, status_pernikahan, grade, search).
     */
    public function index(Request $request)
    {
        $query = MasterMutawwif::query();

        if ($request->has('is_active') && $request->is_active !== '') {
            $query->where('is_active', (bool) $request->is_active);
        }
        if ($request->filled('jenis_kelamin')) {
            $query->where('jenis_kelamin', $request->jenis_kelamin);
        }
        if ($request->filled('status_pernikahan')) {
            $query->where('status_pernikahan', $request->status_pernikahan);
        }
        if ($request->filled('grade')) {
            $query->where('grade', $request->grade);
        }
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where(function ($qry) use ($q) {
                $qry->where('nama_lengkap', 'like', $q)->orWhere('keterangan', 'like', $q);
            });
        }

        $perPage = min((int) $request->get('per_page', 15), 100);
        $items = $query->orderBy('urutan')->orderBy('nama_lengkap')->paginate($perPage);

        $data = collect($items->items())->map(function ($row) {
            return [
                'id' => $row->id,
                'nama_lengkap' => $row->nama_lengkap,
                'jenis_kelamin' => $row->jenis_kelamin,
                'status_pernikahan' => $row->status_pernikahan,
                'grade' => $row->grade,
                'foto' => $row->foto,
                'foto_url' => self::buildFotoUrl($row->foto),
                'harga_per_hari' => (int) $row->harga_per_hari,
                'keterangan' => $row->keterangan,
                'urutan' => (int) $row->urutan,
                'is_active' => (bool) $row->is_active,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ];
        });

        return response()->json([
            'status' => true,
            'message' => 'Daftar master mutawwif berhasil diambil',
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
        $query = MasterMutawwif::query()->orderBy('urutan')->orderBy('nama_lengkap');

        if ($request->has('is_active') && $request->is_active !== '') {
            $query->where('is_active', (bool) $request->is_active);
        }
        if ($request->filled('jenis_kelamin')) {
            $query->where('jenis_kelamin', $request->jenis_kelamin);
        }
        if ($request->filled('status_pernikahan')) {
            $query->where('status_pernikahan', $request->status_pernikahan);
        }
        if ($request->filled('grade')) {
            $query->where('grade', $request->grade);
        }
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where('nama_lengkap', 'like', $q);
        }

        $limit = min((int) $request->get('limit', 50), 200);
        $items = $query->limit($limit)->get();

        return response()->json([
            'status' => true,
            'message' => 'Daftar master mutawwif berhasil diambil',
            'data' => $items->map(fn ($v) => [
                'id' => $v->id,
                'nama_lengkap' => $v->nama_lengkap,
                'jenis_kelamin' => $v->jenis_kelamin,
                'status_pernikahan' => $v->status_pernikahan,
                'grade' => $v->grade,
                'foto' => $v->foto,
                'foto_url' => self::buildFotoUrl($v->foto),
                'harga_per_hari' => (int) $v->harga_per_hari,
                'keterangan' => $v->keterangan,
                'urutan' => (int) $v->urutan,
                'is_active' => (bool) $v->is_active,
            ]),
        ]);
    }

    /**
     * Public API: list master mutawwif untuk halaman /mitra/komponen/mutawwif (no auth).
     */
    public function listPublic(Request $request)
    {
        $query = MasterMutawwif::where('is_active', true)->orderBy('urutan')->orderBy('nama_lengkap');
        if ($request->filled('jenis_kelamin')) {
            $query->where('jenis_kelamin', $request->jenis_kelamin);
        }
        if ($request->filled('status_pernikahan')) {
            $query->where('status_pernikahan', $request->status_pernikahan);
        }
        if ($request->filled('grade')) {
            $query->where('grade', $request->grade);
        }
        $items = $query->get();

        return response()->json([
            'status' => true,
            'message' => 'OK',
            'data' => $items->map(fn ($v) => [
                'id' => $v->id,
                'nama_lengkap' => $v->nama_lengkap,
                'jenis_kelamin' => $v->jenis_kelamin,
                'status_pernikahan' => $v->status_pernikahan,
                'grade' => $v->grade,
                'foto' => $v->foto,
                'foto_url' => self::buildFotoUrl($v->foto),
                'harga_per_hari' => (int) $v->harga_per_hari,
                'keterangan' => $v->keterangan,
                'urutan' => (int) $v->urutan,
            ]),
        ], 200);
    }

    public function show($id)
    {
        $item = MasterMutawwif::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master mutawwif tidak ditemukan'], 404);
        }

        $data = $item->toArray();
        $data['foto_url'] = self::buildFotoUrl($item->foto);

        return response()->json([
            'status' => true,
            'message' => 'Detail master mutawwif berhasil diambil',
            'data' => $data,
        ]);
    }

    /**
     * Upload foto mutawwif (multipart: file, mutawwif_id).
     */
    public function uploadFoto(Request $request)
    {
        $request->validate([
            'mutawwif_id' => 'required|exists:master_mutawwif_m,id',
            'file' => 'required|file|image|max:5120',
        ]);

        $item = MasterMutawwif::find($request->mutawwif_id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master mutawwif tidak ditemukan'], 404);
        }

        Storage::disk('public')->makeDirectory('foto_mutawwif');
        $path = $request->file('file')->store('foto_mutawwif', 'public');

        // Hapus foto lama kalau ada (best-effort).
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
            'nama_lengkap' => 'required|string|max:150',
            'jenis_kelamin' => 'required|in:laki,perempuan',
            'status_pernikahan' => 'required|in:lajang,menikah,janda,duda,lainnya',
            'grade' => 'required|in:junior,profesional',
            'foto' => 'nullable|string|max:500',
            'harga_per_hari' => 'required|numeric|min:0',
            'keterangan' => 'nullable|string',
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

        $item = MasterMutawwif::create([
            'nama_lengkap' => $request->nama_lengkap,
            'jenis_kelamin' => $request->jenis_kelamin,
            'status_pernikahan' => $request->status_pernikahan,
            'grade' => $request->grade,
            'foto' => $request->foto,
            'harga_per_hari' => (int) round((float) $request->harga_per_hari),
            'keterangan' => $request->keterangan,
            'urutan' => (int) ($request->urutan ?? 0),
            'is_active' => $request->boolean('is_active', true),
        ]);

        $data = $item->toArray();
        $data['foto_url'] = self::buildFotoUrl($item->foto);

        return response()->json([
            'status' => true,
            'message' => 'Master mutawwif berhasil ditambahkan',
            'data' => $data,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $item = MasterMutawwif::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master mutawwif tidak ditemukan'], 404);
        }

        $rules = [
            'nama_lengkap' => 'sometimes|string|max:150',
            'jenis_kelamin' => 'sometimes|in:laki,perempuan',
            'status_pernikahan' => 'sometimes|in:lajang,menikah,janda,duda,lainnya',
            'grade' => 'sometimes|in:junior,profesional',
            'foto' => 'nullable|string|max:500',
            'harga_per_hari' => 'sometimes|numeric|min:0',
            'keterangan' => 'nullable|string',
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

        if ($request->has('nama_lengkap')) $item->nama_lengkap = $request->nama_lengkap;
        if ($request->has('jenis_kelamin')) $item->jenis_kelamin = $request->jenis_kelamin;
        if ($request->has('status_pernikahan')) $item->status_pernikahan = $request->status_pernikahan;
        if ($request->has('grade')) $item->grade = $request->grade;
        if (array_key_exists('foto', $request->all())) $item->foto = $request->foto;
        if ($request->has('harga_per_hari')) $item->harga_per_hari = (int) round((float) $request->harga_per_hari);
        if (array_key_exists('keterangan', $request->all())) $item->keterangan = $request->keterangan;
        if (array_key_exists('urutan', $request->all())) $item->urutan = (int) $request->urutan;
        if ($request->has('is_active')) $item->is_active = $request->boolean('is_active');
        $item->save();

        $data = $item->toArray();
        $data['foto_url'] = self::buildFotoUrl($item->foto);

        return response()->json([
            'status' => true,
            'message' => 'Master mutawwif berhasil diupdate',
            'data' => $data,
        ]);
    }

    public function destroy($id)
    {
        $item = MasterMutawwif::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master mutawwif tidak ditemukan'], 404);
        }

        // Hapus foto file (best-effort), lalu delete row.
        if ($item->foto && Storage::disk('public')->exists($item->foto)) {
            Storage::disk('public')->delete($item->foto);
        }
        $item->delete();

        return response()->json([
            'status' => true,
            'message' => 'Master mutawwif berhasil dihapus',
        ]);
    }
}

