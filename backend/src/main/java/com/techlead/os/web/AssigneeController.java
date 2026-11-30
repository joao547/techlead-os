package com.techlead.os.web;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.techlead.os.service.AssigneeService;
import com.techlead.os.web.dto.AssigneeRequest;
import com.techlead.os.web.dto.AssigneeResponse;

@RestController
@RequestMapping("/api/assignees")
public class AssigneeController {

    private final AssigneeService service;

    public AssigneeController(AssigneeService service) {
        this.service = service;
    }

    @GetMapping
    public List<AssigneeResponse> list(@RequestParam(required = false) String status) {
        return service.list(status);
    }

    @PostMapping
    public ResponseEntity<AssigneeResponse> create(@RequestBody AssigneeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public AssigneeResponse update(@PathVariable Long id, @RequestBody AssigneeRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/inactivate")
    public AssigneeResponse inactivate(@PathVariable Long id) {
        return service.inactivate(id);
    }

    @PostMapping("/{id}/reactivate")
    public AssigneeResponse reactivate(@PathVariable Long id) {
        return service.reactivate(id);
    }
}
