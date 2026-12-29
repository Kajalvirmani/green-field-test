package com.codewalnut.catalog;
import java.util.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Sort;

@Service
public class CatalogService {
    private static final List<String> CATEGORIES = List.of("TOOLS", "OFFICE", "ELECTRONICS");
    private static final int MIN_PAGE = 0;
    private static final int MAX_PAGE = 1000;
    private static final int MIN_SIZE = 1;
    private static final int MAX_SIZE = 100;
    private static final int MAX_QUERY_LENGTH = 80;

    private final MongoTemplate mongo;
    public CatalogService(MongoTemplate mongo) { this.mongo=mongo; }
    public SearchResponse search(String q, String category, int page, int size) {
        SearchParameters parameters = validate(q, category, page, size);
        Criteria criteria = buildCriteria(parameters);
        long total = countMatches(criteria);
        List<CatalogProductView> items = findPage(criteria, parameters);
        return new SearchResponse(
            items, parameters.page(), parameters.size(), total, calculateTotalPages(total, parameters.size()));
    }
    public void setVisibility(String id, boolean active) {
        if (id == null || id.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product id is required");
        }
        var result = mongo.updateFirst(
            Query.query(Criteria.where("_id").is(id)),
            new Update().set("active", active),
            Product.class);
        if (result.getMatchedCount() == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
        }
    }

    SearchParameters validate(String q, String category, int page, int size) {
        if (page < MIN_PAGE || page > MAX_PAGE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "page must be between 0 and 1000");
        }
        if (size < MIN_SIZE || size > MAX_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "size must be between 1 and 100");
        }
        String normalized = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        if (normalized.length() > MAX_QUERY_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "q must contain at most 80 characters");
        }
        String trimmedCategory = category == null ? "" : category.trim();
        if (!trimmedCategory.isEmpty()
            && !CATEGORIES.contains(trimmedCategory)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid category");
        }
        return new SearchParameters(normalized, trimmedCategory, page, size);
    }

    String normalizeAndValidate(String q, String category, int page, int size) {
        return validate(q, category, page, size).prefix();
    }

    private Criteria buildCriteria(SearchParameters parameters) {
        Criteria criteria = Criteria.where("active").is(true);
        if (!parameters.prefix().isEmpty()) {
            criteria = criteria.and("nameKey")
                .gte(parameters.prefix())
                .lt(prefixUpperBound(parameters.prefix()));
        }
        if (!parameters.category().isEmpty()) {
            criteria = criteria.and("category").is(parameters.category());
        }
        return criteria;
    }

    private long countMatches(Criteria criteria) {
        return mongo.count(Query.query(criteria), Product.class);
    }

    private List<CatalogProductView> findPage(Criteria criteria, SearchParameters parameters) {
        Query query = Query.query(criteria)
            .with(Sort.by(Sort.Order.asc("nameKey"), Sort.Order.asc("_id")))
            .skip((long) parameters.page() * parameters.size())
            .limit(parameters.size());
        query.fields().include("name", "nameKey", "category", "priceCents", "active");
        return mongo.find(query, Product.class).stream()
            .map(CatalogProductView::from)
            .toList();
    }

    private static long calculateTotalPages(long total, int size) {
        return total == 0 ? 0 : (total + size - 1) / size;
    }

    static String prefixUpperBound(String prefix) {
        char[] chars = prefix.toCharArray();
        for (int i = chars.length - 1; i >= 0; i--) {
            if (chars[i] != Character.MAX_VALUE) {
                chars[i]++;
                return new String(chars, 0, i + 1);
            }
        }
        return "\uffff";
    }

    record SearchParameters(String prefix, String category, int page, int size) {}
}
