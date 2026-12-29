package com.codewalnut.catalog;

import java.io.IOException;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonNode;

public class StrictBooleanDeserializer extends JsonDeserializer<Boolean> {
    @Override
    public Boolean deserialize(JsonParser parser, DeserializationContext context) throws IOException {
        JsonNode node = parser.getCodec().readTree(parser);
        if (node == null || !node.isBoolean()) {
            throw com.fasterxml.jackson.databind.exc.InvalidFormatException.from(
                parser, "active must be a JSON boolean", node, Boolean.class);
        }
        return node.booleanValue();
    }
}
