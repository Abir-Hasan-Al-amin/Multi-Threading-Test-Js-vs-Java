package com.example.java_cpu;

import org.springframework.web.bind.annotation.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.context.annotation.Configuration;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/")
public class CpuController {

    private static final Logger logger = LoggerFactory.getLogger(CpuController.class);

    @Autowired
    CpuService cpuService;

    @GetMapping("/block")
    public String blocking() {
        logger.info("➡️ /block endpoint called");
        long ans = cpuService.heavyComputation();
        return "Blocking done: " + ans;
    }

    @GetMapping("/nonblock")
    public CompletableFuture<String> nonBlocking() {
        logger.info("➡️ /nonblock endpoint called");
        return cpuService.asyncHeavyComputation().thenApply(ans -> "Non-blocking done: " + ans);
    }
}

@Service
class CpuService {
    private static final Logger logger = LoggerFactory.getLogger(CpuService.class);

    public long heavyComputation() {
        logger.info("🔥 Starting heavy computation");
        long ans = 0;
        for (long i = 0; i < 1_000_000_000L; i++) ans++;
        logger.info("✅ Finished heavy computation");
        return ans;
    }

    @Async
    public CompletableFuture<Long> asyncHeavyComputation() {
        return CompletableFuture.supplyAsync(this::heavyComputation);
    }
}

@Configuration
@EnableAsync
class AsyncConfig {}

//  ./mvnw spring-boot:run