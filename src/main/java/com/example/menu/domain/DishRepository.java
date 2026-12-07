package com.example.menu.domain;

import jakarta.persistence.LockModeType; 
//LockModeType这是一个枚举类，用于指定数据库访问时使用什么锁，主要解决并发访问产生的数据一致性问题。
//常用枚举值	                        含义
//NONE	                            不额外指定锁
//OPTIMISTIC	                    乐观锁
//OPTIMISTIC_FORCE_INCREMENT	    乐观锁并强制增加版本号
//PESSIMISTIC_READ	                悲观读锁
//PESSIMISTIC_WRITE	                悲观写锁
//PESSIMISTIC_FORCE_INCREMENT	    悲观写锁并强制增加版本号
import org.springframework.data.jpa.repository.JpaRepository;//Spring Data JPA 中非常核心的接口。继承它之后，不需要自己编写基础的 SQL，就能直接进行数据库操作。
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
