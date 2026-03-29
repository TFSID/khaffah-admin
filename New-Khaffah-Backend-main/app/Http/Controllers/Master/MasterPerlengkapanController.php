<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\MasterPerlengkapan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class MasterPerlengkapanController extends Controller
{
    /**
     * List perlengkapan (paginated, filter by is_active & search).
     */
    public function index(Request $request)
    {
        $query = MasterPerlengkapan::query();

        if ($request->has('is_active') && $request->is_active !== '') {
            $query->where('is_active', (bool) $request->is_active);
        }
        if ($request->filled('jenis_perlengkapan')) {
            $query->where('jenis_perlengkapan', $request->jenis_perlengkapan);
        }
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where(function ($qry) use ($q) {
                $qry->where('nama_layanan', 'like', $q)->orWhere('slug', 'like', $q);
            });
        }

        $perPage = min((int) $request->get('per_page', 15), 100);
        $items = $query->orderBy('urutan')->orderBy('nama_layanan')->paginate($perPage);

        return response()->json([
            'status' => true,
            'message' => 'Daftar master perlengkapan berhasil diambil',
            'data' => $items->items(),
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
        $query = MasterPerlengkapan::where('is_active', true)->orderBy('urutan')->orderBy('nama_layanan');

        if ($request->filled('jenis_perlengkapan')) {
            $query->where('jenis_perlengkapan', $request->jenis_perlengkapan);
        }
        if ($request->filled('search')) {
            $q = '%' . $request->search . '%';
            $query->where(function ($qry) use ($q) {
                $qry->where('nama_layanan', 'like', $q)->orWhere('slug', 'like', $q);
            });
        }

        $limit = min((int) $request->get('limit', 50), 200);
        $items = $query->limit($limit)->get();

        return response()->json([
            'status' => true,
            'message' => 'Daftar master perlengkapan berhasil diambil',
            'data' => $items->map(fn ($v) => [
                'id' => $v->id,
                'nama_layanan' => $v->nama_layanan,
                'slug' => $v->slug,
                'jenis_perlengkapan' => $v->jenis_perlengkapan,
                'deskripsi' => $v->deskripsi,
                'harga' => (int) $v->harga,
                'urutan' => $v->urutan,
            ]),
        ]);
    }

    /**
     * Public API: list master perlengkapan untuk halaman /mitra/komponen/perlengkapan (no auth).
     */
    public function listPublic(Request $request)
    {
        $query = MasterPerlengkapan::where('is_active', true)->orderBy('urutan')->orderBy('nama_layanan');
        if ($request->filled('jenis_perlengkapan')) {
            $query->where('jenis_perlengkapan', $request->jenis_perlengkapan);
        }
        $items = $query->get();

        return response()->json([
            'status' => true,
            'message' => 'OK',
            'data' => $items->map(fn ($v) => [
                'id' => $v->id,
                'nama_layanan' => $v->nama_layanan,
                'slug' => $v->slug,
                'jenis_perlengkapan' => $v->jenis_perlengkapan,
                'deskripsi' => $v->deskripsi,
                'harga' => (int) $v->harga,
                'urutan' => $v->urutan,
            ]),
        ], 200);
    }

    public function show($id)
    {
        $item = MasterPerlengkapan::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master perlengkapan tidak ditemukan'], 404);
        }
        return response()->json([
            'status' => true,
            'message' => 'Detail master perlengkapan berhasil diambil',
            'data' => $item,
        ]);
    }

    public function store(Request $request)
    {
        $rules = [
            'nama_layanan' => 'required|string|max:150',
            'slug' => 'nullable|string|max:80|unique:master_perlengkapan_m,slug',
            'jenis_perlengkapan' => 'required|in:laki,perempuan',
            'deskripsi' => 'nullable|string',
            'harga' => 'required|numeric|min:0',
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

        $slug = $request->filled('slug') ? $request->slug : Str::slug($request->nama_layanan);
        if (MasterPerlengkapan::where('slug', $slug)->exists()) {
            $slug = $slug . '-' . time();
        }

        $item = MasterPerlengkapan::create([
            'nama_layanan' => $request->nama_layanan,
            'slug' => $slug,
            'jenis_perlengkapan' => $request->jenis_perlengkapan,
            'deskripsi' => $request->deskripsi,
            'harga' => (int) round((float) $request->harga),
            'urutan' => (int) ($request->urutan ?? 0),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Master perlengkapan berhasil ditambahkan',
            'data' => $item,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $item = MasterPerlengkapan::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master perlengkapan tidak ditemukan'], 404);
        }

        $rules = [
            'nama_layanan' => 'sometimes|string|max:150',
            'slug' => 'sometimes|string|max:80|unique:master_perlengkapan_m,slug,' . $id,
            'jenis_perlengkapan' => 'sometimes|in:laki,perempuan',
            'deskripsi' => 'nullable|string',
            'harga' => 'sometimes|numeric|min:0',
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

        if ($request->has('nama_layanan')) $item->nama_layanan = $request->nama_layanan;
        if ($request->has('slug')) $item->slug = $request->slug;
        if ($request->has('jenis_perlengkapan')) $item->jenis_perlengkapan = $request->jenis_perlengkapan;
        if (array_key_exists('deskripsi', $request->all())) $item->deskripsi = $request->deskripsi;
        if ($request->has('harga')) $item->harga = (int) round((float) $request->harga);
        if (array_key_exists('urutan', $request->all())) $item->urutan = (int) $request->urutan;
        if ($request->has('is_active')) $item->is_active = $request->boolean('is_active');
        $item->save();

        return response()->json([
            'status' => true,
            'message' => 'Master perlengkapan berhasil diupdate',
            'data' => $item,
        ]);
    }

    public function destroy($id)
    {
        $item = MasterPerlengkapan::find($id);
        if (! $item) {
            return response()->json(['status' => false, 'message' => 'Master perlengkapan tidak ditemukan'], 404);
        }
        $item->delete();
        return response()->json([
            'status' => true,
            'message' => 'Master perlengkapan berhasil dihapus',
        ]);
    }
}

