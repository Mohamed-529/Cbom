import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assess,validateIssueKey} from '../src/policy.mjs';
test('unknown action blocked',()=>assert.equal(assess({action:'restart'}).decision,'BLOCK'));
test('missing evidence blocked',()=>assert.equal(assess({action:'suggest-owner'}).decision,'BLOCK'));
test('approval flag cannot authorize writes',()=>assert.equal(assess({action:'suggest-owner',evidence:[{id:'OPS-1'}],approved:true}).decision,'REVIEW'));
test('invalid key rejected',()=>assert.throws(()=>validateIssueKey('../admin')));
test('valid key accepted',()=>assert.equal(validateIssueKey('OPS-123'),'OPS-123'));
