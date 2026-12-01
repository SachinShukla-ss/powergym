package com.gym.powergym.payments;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    public Map<String, Object> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String mode,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate
    ) {
        return Map.of("success", true, "payments", paymentService.listPayments(search, mode, fromDate, toDate));
    }

    @PostMapping
    public Map<String, Object> collect(@RequestBody Map<String, Object> body) {
        return paymentService.collectDueOrPayment(body);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Integer id) {
        return paymentService.deletePayment(id);
    }
}
