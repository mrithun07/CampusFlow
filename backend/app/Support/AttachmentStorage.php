<?php

namespace App\Support;

use App\Models\Complaint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class AttachmentStorage
{
    public static function storeUploadedFile(Complaint $complaint, UploadedFile $file): array
    {
        $safeBase = Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME)) ?: 'photo';
        $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $filename = $safeBase.'-'.Str::random(6).'.'.$ext;
        $directory = 'complaints/'.$complaint->ticket_code;

        $path = $file->storeAs($directory, $filename, 'public');

        return [
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'mime_type' => $file->getMimeType() ?: 'image/jpeg',
            'size_bytes' => (int) ($file->getSize() ?: 0),
            'external_url' => null,
            'is_demo' => false,
        ];
    }

    public static function storePayloadAttachment(Complaint $complaint, array|string $item): array
    {
        if (is_string($item)) {
            return [
                'file_name' => Str::limit($item, 180, ''),
                'file_path' => null,
                'mime_type' => null,
                'size_bytes' => 0,
                'external_url' => null,
                'is_demo' => false,
            ];
        }

        $name = (string) ($item['name'] ?? 'attachment.png');
        $rawUrl = (string) ($item['url'] ?? $item['previewUrl'] ?? '');

        if (preg_match('/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i', $rawUrl, $matches)) {
            $binary = base64_decode($matches[2], true);
            if ($binary !== false && strlen($binary) <= 5 * 1024 * 1024) {
                $ext = strtolower($matches[1]) === 'jpeg' ? 'jpg' : strtolower($matches[1]);
                $safeBase = Str::slug(pathinfo($name, PATHINFO_FILENAME)) ?: 'upload';
                $path = 'complaints/'.$complaint->ticket_code.'/'.$safeBase.'-'.Str::random(6).'.'.$ext;

                Storage::disk('public')->put($path, $binary);

                return [
                    'file_name' => Str::limit($name, 180, ''),
                    'file_path' => $path,
                    'mime_type' => 'image/'.$ext,
                    'size_bytes' => strlen($binary),
                    'external_url' => null,
                    'is_demo' => false,
                ];
            }
        }

        return [
            'file_name' => Str::limit($name, 180, ''),
            'file_path' => null,
            'mime_type' => null,
            'size_bytes' => 0,
            'external_url' => $rawUrl ?: null,
            'is_demo' => false,
        ];
    }
}
