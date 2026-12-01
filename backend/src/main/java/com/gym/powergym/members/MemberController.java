package com.gym.powergym.members;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    public Map<String, Object> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status
    ) {
        return Map.of("success", true, "members", memberService.listMembers(search, status));
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable Integer id) {
        return memberService.getMemberDetail(id);
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        return memberService.createMember(body);
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        return memberService.updateMember(id, body);
    }

    @PostMapping("/{id}/renew")
    public Map<String, Object> renew(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        return memberService.renewMembership(id, body);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Integer id) {
        return memberService.deleteMember(id);
    }
}
