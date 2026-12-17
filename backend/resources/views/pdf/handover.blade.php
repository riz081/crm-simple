<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Berita Acara Serah Terima - {{ $project->name }}</title>
    <style>
        @page { margin: 40px 45px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #253746; line-height: 1.6; }
        h1 { font-size: 21px; line-height: 1.3; margin: 8px 0; }
        h2 { font-size: 13px; margin: 24px 0 10px; page-break-after: avoid; }
        .brand { color: #087f5b; font-size: 11px; font-weight: bold; letter-spacing: 2px; }
        .muted { color: #687b89; }
        .rule { border-bottom: 3px solid #087f5b; margin: 18px 0; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 9px; text-align: left; vertical-align: top; }
        .info td { padding: 5px 0; }
        .info td:first-child { width: 130px; color: #687b89; }
        .stages td, .stages th { border-bottom: 1px solid #e2e8ed; }
        th { background: #edf6f1; color: #087f5b; }
        .photo { page-break-inside: avoid; border: 1px solid #e2e8ed; padding: 12px; margin: 12px 0; }
        .photo img { max-width: 100%; max-height: 290px; }
        .signature { margin-top: 35px; }
        .signature td { width: 50%; text-align: center; }
        .sign-space { height: 65px; }
        .note { white-space: pre-wrap; word-wrap: break-word; }
        .documentation { page-break-before: always; }
    </style>
</head>
<body>
    <div class="brand">CRM SIMPLE / PROJECT MONITORING</div>
    <h1>Berita Acara<br>Serah Terima Pemasangan</h1>
    <p class="muted">Nomor proyek: #{{ $project->id }} &nbsp; | &nbsp; Tanggal cetak: {{ now()->format('d-m-Y H:i') }} WIB</p>
    <div class="rule"></div>
    <table class="info">
        <tr><td>Nama proyek</td><td><strong>{{ $project->name }}</strong></td></tr>
        <tr><td>Pelanggan</td><td>{{ $project->customer_name }}</td></tr>
        <tr><td>Lokasi pemasangan</td><td class="note">{{ $project->location }}</td></tr>
        <tr><td>Nilai proyek</td><td>Rp {{ number_format((float) $project->value, 2, ',', '.') }}</td></tr>
        <tr><td>Target selesai</td><td>{{ $project->target_date->format('d-m-Y') }}</td></tr>
        <tr><td>Penanggung jawab</td><td>{{ $project->creator->name }}</td></tr>
    </table>
    <p>Dokumen ini merangkum proyek dan dokumentasi pemasangan. Seluruh tugas pada tahap Serah terima telah dinyatakan selesai dalam sistem. Persetujuan para pihak dapat dibubuhkan pada kolom tanda tangan berikut.</p>
    <h2>Ringkasan tahapan</h2>
    <table class="stages">
        <thead><tr><th>No.</th><th>Tahapan</th><th>Tugas selesai</th><th>Status</th></tr></thead>
        <tbody>
        @foreach ($project->stages as $stage)
            <tr>
                <td>{{ $stage->order }}</td>
                <td>{{ $stage->name }}</td>
                <td>{{ $stage->tasks->where('status', 'done')->count() }} / {{ $stage->tasks->count() }}</td>
                <td>{{ ['todo' => 'Belum mulai', 'in_progress' => 'Dikerjakan', 'done' => 'Selesai'][$stage->status] }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>
    <table class="signature">
        <tr><td>Diserahkan oleh</td><td>Diterima oleh</td></tr>
        <tr><td class="sign-space"></td><td class="sign-space"></td></tr>
        <tr><td>{{ $project->creator->name }}</td><td>{{ $project->customer_name }}</td></tr>
        <tr><td>Tanggal: __________________</td><td>Tanggal: __________________</td></tr>
    </table>
    <div @class(['documentation' => $photos->isNotEmpty()])>
    <h2>Dokumentasi lapangan</h2>
    @forelse ($photos as $photo)
        <div class="photo">
            @if ($photo['source'])
                <img src="{{ $photo['source'] }}" alt="Foto dokumentasi">
            @else
                <p class="muted">Foto rusak atau tidak dapat dirender. File asli tersedia pada laporan proyek.</p>
            @endif
            <p class="muted">{{ $photo['date'] }} — {{ $photo['name'] }}</p>
            <p class="note">{{ $photo['notes'] }}</p>
        </div>
    @empty
        <p class="muted">Belum ada foto dokumentasi pada proyek ini.</p>
    @endforelse
    </div>
</body>
</html>
