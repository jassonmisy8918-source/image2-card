<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\SupportTicket;
use App\Services\AdminAuthService;
use App\Services\AdminOperationLogService;
use App\Support\ApiContract;
use Illuminate\Http\Request;

class AdminSupportTicketController extends Controller
{
    public function index(Request $request): array
    {
        $query = SupportTicket::query()->with(['user', 'handler']);
        $this->applyFilters($query, $request);

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request))
            ->through(fn (SupportTicket $ticket): array => ApiContract::supportTicket($ticket, true))
            ->toArray());
    }

    public function show(SupportTicket $supportTicket): array
    {
        return $this->success([
            'ticket' => ApiContract::supportTicket($supportTicket->load(['user', 'handler']), true),
        ]);
    }

    public function update(
        SupportTicket $supportTicket,
        Request $request,
        AdminOperationLogService $log,
    ): array {
        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:open,pending,resolved,closed'],
            'priority' => ['nullable', 'string', 'in:low,normal,high,urgent'],
            'admin_reply' => ['nullable', 'string', 'max:2000'],
            'adminReply' => ['nullable', 'string', 'max:2000'],
            'admin_note' => ['nullable', 'string', 'max:2000'],
            'adminNote' => ['nullable', 'string', 'max:2000'],
        ]);

        $previousStatus = (string) $supportTicket->status;
        $previousPriority = (string) $supportTicket->priority;
        $nextStatus = $data['status'] ?? $previousStatus;
        $nextPriority = $data['priority'] ?? $previousPriority;
        $adminReply = $data['admin_reply'] ?? $data['adminReply'] ?? $supportTicket->admin_reply;
        $adminNote = $data['admin_note'] ?? $data['adminNote'] ?? $supportTicket->admin_note;
        $admin = $request->attributes->get(AdminAuthService::REQUEST_ADMIN_USER);

        $supportTicket->forceFill([
            'status' => $nextStatus,
            'priority' => $nextPriority,
            'admin_reply' => $adminReply,
            'admin_note' => $adminNote,
            'handled_by_admin_user_id' => $admin instanceof AdminUser ? $admin->id : $supportTicket->handled_by_admin_user_id,
            'handled_at' => $this->shouldMarkHandled($supportTicket, $previousStatus, $nextStatus, $adminReply, $adminNote)
                ? now()
                : $supportTicket->handled_at,
            'closed_at' => $nextStatus === 'closed'
                ? ($supportTicket->closed_at ?? now())
                : null,
        ])->save();

        $log->record($request, 'support_tickets.update', 'support_ticket', (int) $supportTicket->id, [
            'previous_status' => $previousStatus,
            'next_status' => $nextStatus,
            'previous_priority' => $previousPriority,
            'next_priority' => $nextPriority,
            'has_admin_reply' => trim((string) $adminReply) !== '',
            'has_admin_note' => trim((string) $adminNote) !== '',
        ]);

        return $this->success([
            'ticket' => ApiContract::supportTicket($supportTicket->refresh()->load(['user', 'handler']), true),
        ]);
    }

    private function applyFilters($query, Request $request): void
    {
        foreach (['status', 'category', 'priority', 'related_type'] as $field) {
            if ($request->filled($field)) {
                $query->where($field, (string) $request->query($field));
            }
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', (int) $request->query('user_id'));
        }

        if ($request->filled('related_id')) {
            $query->where('related_id', (int) $request->query('related_id'));
        }

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->query('keyword'));
            $query->where(static function ($inner) use ($keyword): void {
                $inner->where('subject', 'like', '%' . $keyword . '%')
                    ->orWhere('content', 'like', '%' . $keyword . '%')
                    ->orWhere('admin_reply', 'like', '%' . $keyword . '%')
                    ->orWhere('contact', 'like', '%' . $keyword . '%');

                if (ctype_digit($keyword)) {
                    $inner->orWhere('id', (int) $keyword)
                        ->orWhere('related_id', (int) $keyword);
                }
            });
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }
    }

    private function shouldMarkHandled(
        SupportTicket $ticket,
        string $previousStatus,
        string $nextStatus,
        mixed $adminReply,
        mixed $adminNote,
    ): bool {
        if ($previousStatus !== $nextStatus && in_array($nextStatus, ['pending', 'resolved', 'closed'], true)) {
            return true;
        }

        return trim((string) $adminReply) !== trim((string) $ticket->admin_reply)
            || trim((string) $adminNote) !== trim((string) $ticket->admin_note);
    }
}
