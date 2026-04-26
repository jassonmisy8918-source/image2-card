<?php

declare(strict_types=1);

namespace App\Http\Controllers\Miniapp;

use App\Http\Controllers\Controller;
use App\Models\AdRewardRecord;
use App\Models\DiamondLedger;
use App\Models\GenerationTask;
use App\Models\PaymentOrder;
use App\Models\RewardRecord;
use App\Models\SupportTicket;
use App\Support\ApiContract;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class SupportTicketController extends Controller
{
    private const CATEGORIES = ['generation', 'payment', 'reward', 'account', 'other'];
    private const RELATED_TYPES = [
        'generation_task',
        'payment_order',
        'diamond_ledger',
        'reward_record',
        'ad_reward_record',
        'other',
    ];

    public function index(Request $request): array
    {
        $query = SupportTicket::query()
            ->where('user_id', $request->user()->id);

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('category')) {
            $query->where('category', (string) $request->query('category'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', (string) $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', (string) $request->query('date_to'));
        }

        return $this->success($query
            ->latest()
            ->paginate($this->perPage($request, 20, 100))
            ->through(fn (SupportTicket $ticket): array => ApiContract::supportTicket($ticket))
            ->toArray());
    }

    public function store(Request $request): array
    {
        $data = $request->validate([
            'category' => ['required', 'string', 'in:' . implode(',', self::CATEGORIES)],
            'subject' => ['required', 'string', 'max:120'],
            'content' => ['required', 'string', 'max:2000'],
            'contact' => ['nullable', 'string', 'max:120'],
            'related_type' => ['nullable', 'string', 'in:' . implode(',', self::RELATED_TYPES)],
            'relatedType' => ['nullable', 'string', 'in:' . implode(',', self::RELATED_TYPES)],
            'related_id' => ['nullable', 'integer', 'min:1'],
            'relatedId' => ['nullable', 'integer', 'min:1'],
            'client_context' => ['nullable', 'array'],
            'clientContext' => ['nullable', 'array'],
        ]);

        $relatedType = $data['related_type'] ?? $data['relatedType'] ?? null;
        $relatedId = $data['related_id'] ?? $data['relatedId'] ?? null;
        if ($relatedType !== null && $relatedType !== 'other' && $relatedId === null) {
            throw ValidationException::withMessages([
                'related_id' => 'Related object id is required when related type is provided.',
            ]);
        }

        if ($relatedType !== null && $relatedId !== null) {
            $this->assertRelatedObjectBelongsToUser($relatedType, (int) $relatedId, (int) $request->user()->id);
        }

        $ticket = SupportTicket::query()->create([
            'user_id' => $request->user()->id,
            'category' => $data['category'],
            'status' => 'open',
            'priority' => 'normal',
            'subject' => trim((string) $data['subject']),
            'content' => trim((string) $data['content']),
            'contact' => $this->nullableTrim($data['contact'] ?? null),
            'related_type' => $relatedType,
            'related_id' => $relatedId,
            'client_context' => $this->sanitizeClientContext($data['client_context'] ?? $data['clientContext'] ?? []),
        ]);

        return $this->accepted(['ticket' => ApiContract::supportTicket($ticket)], 'created');
    }

    public function show(Request $request, SupportTicket $supportTicket): array
    {
        if ((int) $supportTicket->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        return $this->success(['ticket' => ApiContract::supportTicket($supportTicket)]);
    }

    private function assertRelatedObjectBelongsToUser(string $relatedType, int $relatedId, int $userId): void
    {
        $exists = match ($relatedType) {
            'generation_task' => GenerationTask::query()->whereKey($relatedId)->where('user_id', $userId)->exists(),
            'payment_order' => PaymentOrder::query()->whereKey($relatedId)->where('user_id', $userId)->exists(),
            'diamond_ledger' => DiamondLedger::query()->whereKey($relatedId)->where('user_id', $userId)->exists(),
            'reward_record' => RewardRecord::query()->whereKey($relatedId)->where('user_id', $userId)->exists(),
            'ad_reward_record' => AdRewardRecord::query()->whereKey($relatedId)->where('user_id', $userId)->exists(),
            default => true,
        };

        if (! $exists) {
            throw ValidationException::withMessages([
                'related_id' => 'Related object was not found for the current user.',
            ]);
        }
    }

    /**
     * @param array<string, mixed> $context
     * @return array<string, int|string>
     */
    private function sanitizeClientContext(array $context): array
    {
        $safe = [];
        foreach (['page', 'scene', 'platform', 'version', 'clientEventId'] as $key) {
            if (isset($context[$key]) && is_scalar($context[$key])) {
                $safe[$key] = mb_substr((string) $context[$key], 0, 160);
            }
        }

        foreach (['imageTypeId', 'generationTaskId', 'orderId'] as $key) {
            if (isset($context[$key]) && is_numeric($context[$key])) {
                $safe[$key] = (int) $context[$key];
            }
        }

        return $safe;
    }

    private function nullableTrim(mixed $value): ?string
    {
        $trimmed = trim((string) ($value ?? ''));

        return $trimmed === '' ? null : $trimmed;
    }
}
