<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class HandoverController extends Controller
{
    public function __invoke(Project $project): Response
    {
        Gate::authorize('view', $project);
        $project->load('stages.tasks', 'fieldReports.photos', 'creator');
        $handover = $project->stages->firstWhere('order', 5);
        if (! $handover || $handover->tasks->isEmpty() || $handover->tasks->contains(fn ($task) => $task->status !== 'done')) {
            throw ValidationException::withMessages(['stage' => 'Seluruh tugas tahap Serah terima harus selesai sebelum PDF dibuat.']);
        }

        $photos = $project->fieldReports->flatMap(function ($report) {
            return $report->photos->map(function ($photo) use ($report) {
                $disk = Storage::disk('public');
                if (! $disk->exists($photo->path)) {
                    return null;
                }

                return [
                    'source' => $this->photoSource($disk->get($photo->path)),
                    'name' => $photo->original_name,
                    'date' => $report->report_date->format('d-m-Y'),
                    'notes' => $report->notes,
                ];
            })->filter();
        });

        $options = new Options;
        $options->setIsRemoteEnabled(false);
        $options->setIsPhpEnabled(false);
        $options->setIsJavascriptEnabled(false);
        $options->setAllowedProtocols(['data://', 'file://']);
        $options->setChroot([storage_path('app/public'), base_path('vendor/dompdf/dompdf/lib/fonts')]);
        $pdf = new Dompdf($options);
        $pdf->setPaper('A4');
        $pdf->loadHtml(view('pdf.handover', compact('project', 'photos'))->render(), 'UTF-8');
        $pdf->render();

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="berita-acara-proyek-'.$project->id.'.pdf"',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /** Keep full-resolution originals in storage, but bound image sizes in the PDF. */
    private function photoSource(string $contents): ?string
    {
        $image = @imagecreatefromstring($contents);
        if ($image === false) {
            return null;
        }

        $scale = min(1, 1000 / imagesx($image), 750 / imagesy($image));
        $width = max(1, (int) (imagesx($image) * $scale));
        $height = max(1, (int) (imagesy($image) * $scale));
        $preview = imagecreatetruecolor($width, $height);
        imagefill($preview, 0, 0, imagecolorallocate($preview, 255, 255, 255));
        imagecopyresampled($preview, $image, 0, 0, 0, 0, $width, $height, imagesx($image), imagesy($image));
        ob_start();
        imagejpeg($preview, null, 82);
        $encoded = base64_encode(ob_get_clean());
        imagedestroy($image);
        imagedestroy($preview);

        return 'data:image/jpeg;base64,'.$encoded;
    }
}
