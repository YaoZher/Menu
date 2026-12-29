package com.example.menu.domain;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findAllByOrderByCreatedAtDescIdDesc(Pageable page);
    List<Submission> findByStatusOrderByCreatedAtDescIdDesc(SubmissionStatus status, Pageable page);

    interface PreviousName {
        Long getDishId();
        String getName();
    }

    // Only published renames can establish a model association. Never expose review details.
    @Query("""
            select s.dishId as dishId, s.beforeSnapshot.name as name from Submission s
            where s.status = com.example.menu.domain.SubmissionStatus.APPROVED
              and s.beforeSnapshot.name <> s.afterSnapshot.name
              and s.beforeSnapshot.name in :names and s.dishId in :dishIds
            order by s.baseVersion
            """)
    List<PreviousName> publishedRenames(@Param("dishIds") List<Long> dishIds,
                                        @Param("names") Set<String> names);

    interface StatusCount {
        SubmissionStatus getStatus();
        long getTotal();
    }

    @Query("select s.status as status, count(s) as total from Submission s group by s.status")
    List<StatusCount> countByReviewStatus();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Submission s where s.id = :id")
    Optional<Submission> findForUpdate(@Param("id") Long id);
}
