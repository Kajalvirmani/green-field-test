package com.codewalnut.catalog;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;

public record VisibilityRequest(
    @JsonDeserialize(using = StrictBooleanDeserializer.class) Boolean active
) {}
