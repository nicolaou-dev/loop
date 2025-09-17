package worker

import (
	"context"
	"log"

	"github.com/hibiken/asynq"
	"github.com/loopmart/loopmart/api/internal/checkout/jobs"
)

func NewServer(redisOpt asynq.RedisClientOpt, checkoutWorker *jobs.CheckoutWorker) *asynq.Server {
	srv := asynq.NewServer(
		redisOpt,
		asynq.Config{
			Concurrency: 10,
			Queues: map[string]int{
				"critical": 6,
				"default":  3,
				"low":      1,
			},
			RetryDelayFunc: asynq.DefaultRetryDelayFunc,
			ErrorHandler: asynq.ErrorHandlerFunc(func(ctx context.Context, task *asynq.Task, err error) {
				retried, _ := asynq.GetRetryCount(ctx)
				maxRetry, _ := asynq.GetMaxRetry(ctx)
				log.Printf("task failed: type=%s retried=%d/%d error=%v", task.Type(), retried, maxRetry, err)
			}),
		},
	)

	mux := asynq.NewServeMux()
	mux.HandleFunc(jobs.TypeProcessCheckoutSession, checkoutWorker.ProcessTask)

	go func() {
		if err := srv.Run(mux); err != nil {
			log.Fatalf("could not run asynq server: %v", err)
		}
	}()

	return srv
}
