package com.example.menu.domain;

import jakarta.persistence.LockModeType; //LockModeType
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;//Java 8 引入的容器类，用于表示一个可能存在、也可能不存在的对象，减少不必要的空指针异常。
import java.util.UUID;

public interface DishRepository extends JpaRepository<Dish, Long> {
    List<Dish> findAllByOrderByUpdatedAtDescIdDesc();
    boolean existsByImageId(UUID imageId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Dish d where d.id = :id")
    Optional<Dish> findForUpdate(@Param("id") Long id);
}
